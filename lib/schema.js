// schema.js:

"use strict";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[0-9a-f]{3}-[0-9a-f]{12}$/i;

class ValidationError extends Error {
  constructor(errors) {
    const message = errors.length
      ? `Schema validation failed: ${errors.join(", ")}`
      : "Schema validation failed";

    super(message);

    this.name = "ValidationError";

    // backward compatibility
    this.errors = errors;

    // structured version
    this.details = errors.map((msg) => {
      const [field, ...rest] = msg.split(" ");
      return {
        field,
        message: rest.join(" "),
      };
    });
  }
}

class Schema {
  constructor(def = {}) {
    if (!def || typeof def !== "object" || Array.isArray(def)) {
      throw new TypeError("Schema must be an object");
    }
    this.def = def;
  }

  validate(
    data = {},
    { partial = false, coerce = true, stripUnknown = true } = {},
  ) {
    const out = {};
    const errors = [];

    for (const [k, c] of Object.entries(this.def)) {
      let v = data[k];
      const exists = Object.hasOwn(data, k);

      if (partial && !exists) continue;

      // default values
      if (v == null && c.default !== undefined) {
        v = typeof c.default === "function" ? c.default() : c.default;
      }

      // required check
      if (c.required && v == null) {
        errors.push(`${k} required`);
        continue;
      }

      if (v == null) continue;

      // envvar special case (ignore input value)
      if (c.type === "envvar") {
        const envName = c.varname;

        if (!envName) {
          errors.push(`${k} missing varname`);
          continue;
        }

        v = process.env[envName];

        if (v == null) {
          errors.push(`${k} missing env var ${envName}`);
          continue;
        }
      }

      // coercion
      if (coerce) v = this._coerce(v, c.type, c);

      // type check
      const typeErr = this._type(k, v, c.type);
      if (typeErr) {
        errors.push(typeErr);
        continue;
      }

      // enum check
      if (c.enum && !c.enum.includes(v)) {
        errors.push(`${k} invalid enum`);
        continue;
      }

      // pattern check
      if (c.pattern) {
        const ok =
          c.pattern instanceof RegExp
            ? c.pattern.test(v)
            : typeof c.pattern.test === "function" && c.pattern.test(v);

        if (!ok) {
          errors.push(`${k} pattern mismatch`);
          continue;
        }
      }

      // min / max
      if (c.min != null && v < c.min) {
        errors.push(`${k} too small`);
        continue;
      }

      if (c.max != null && v > c.max) {
        errors.push(`${k} too large`);
        continue;
      }

      out[k] = v;
    }

    // unknown fields
    if (!stripUnknown) {
      for (const k in data) {
        if (!Object.hasOwn(this.def, k)) {
          out[k] = data[k];
        }
      }
    }

    if (errors.length) {
      throw new ValidationError(errors);
    }

    return out;
  }

  isValid(d, o) {
    try {
      this.validate(d, o);
      return true;
    } catch {
      return false;
    }
  }

  fields() {
    return Object.keys(this.def);
  }

  // ---------------- internal ----------------

  _coerce(v, t, c) {
    switch (t) {
      case "string":
        return String(v);

      case "integer":
        return Number.isInteger(+v) ? +v : v;

      case "number":
        return Number.isFinite(+v) ? +v : v;

      case "boolean":
        return v === "true" ? true : v === "false" ? false : v;

      case "date":
        return v instanceof Date ? v.toISOString().slice(0, 10) : String(v);

      case "datetime":
        return v instanceof Date ? v : new Date(v);

      case "envvar":
        return v;

      default:
        return v;
    }
  }

  _type(k, v, t) {
    switch (t) {
      case "string":
        return typeof v === "string" ? null : `${k} must be string`;

      case "integer":
        return Number.isInteger(v) ? null : `${k} must be integer`;

      case "number":
        return typeof v === "number" ? null : `${k} must be number`;

      case "boolean":
        return typeof v === "boolean" ? null : `${k} must be boolean`;

      case "uuid":
        return UUID.test(v) ? null : `${k} invalid uuid`;

      case "array":
        return Array.isArray(v) ? null : `${k} must be array`;

      case "object":
        return v && typeof v === "object" && !Array.isArray(v)
          ? null
          : `${k} must be object`;

      case "envvar":
        return v != null ? null : `${k} missing env value`;

      default:
        return null;
    }
  }
}

module.exports = { Schema, ValidationError };
