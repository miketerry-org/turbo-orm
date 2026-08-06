"use strict";

const knex = require("knex");

/**
 * DBClient
 *
 * Minimal, testable database abstraction over Knex.
 * Acts as a safe CRUD gateway for Models.
 */
class DBClient {
  constructor() {
    this.knex = null;
  }

  /**
   * Initialize database connection.
   *
   * @param {Object} config Knex database configuration
   */
  async connect(config) {
    if (this.knex) {
      return;
    }

    if (!config || typeof config !== "object") {
      throw new Error(
        "DBClient.connect: database configuration required"
      );
    }

    this.knex = knex(config);
  }


  /**
   * Close database connection.
   */
  async disconnect() {
    if (!this.knex) {
      return;
    }

    await this.knex.destroy();

    this.knex = null;
  }


  /**
   * Verify active database connection.
   */
  ensureConnected(method) {
    if (!this.knex) {
      throw new Error(
        `DBClient.${method}: not connected`
      );
    }
  }


  /**
   * Insert a row.
   *
   * Returns the inserted row.
   */
  async insert(table, values = {}) {
    this.ensureConnected("insert");

    if (!values || Object.keys(values).length === 0) {
      throw new Error(
        "DBClient.insert: values must not be empty"
      );
    }

    const result = await this.knex(table).insert(values);

    const id = Array.isArray(result)
      ? result[0]
      : result;

    if (id === undefined || id === null) {
      throw new Error(
        "DBClient.insert: failed to retrieve inserted id"
      );
    }

    const row = await this.knex(table)
      .where({ id })
      .first();

    if (!row) {
      throw new Error(
        `DBClient.insert: inserted row not found for id ${id}`
      );
    }

    return row;
  }


  /**
   * Find rows.
   */
  async find(table, where = {}, options = {}) {
    this.ensureConnected("find");

    let query = this.knex(table).where(where);

    if (Array.isArray(options.columns)) {
      query = query.select(options.columns);
    }

    if (Array.isArray(options.orderBy)) {
      for (const rule of options.orderBy) {
        if (!rule || !rule.column) {
          continue;
        }

        query = query.orderBy(
          rule.column,
          rule.direction || "asc"
        );
      }
    }

    if (typeof options.limit === "number") {
      query = query.limit(options.limit);
    }

    if (typeof options.offset === "number") {
      query = query.offset(options.offset);
    }

    const rows = await query;

    return Array.isArray(rows)
      ? rows
      : [];
  }


  /**
   * Update rows.
   *
   * Returns affected row count.
   */
  async update(table, where = {}, values = {}) {
    this.ensureConnected("update");

    if (!where || Object.keys(where).length === 0) {
      throw new Error(
        "DBClient.update: where clause must not be empty"
      );
    }

    if (!values || Object.keys(values).length === 0) {
      throw new Error(
        "DBClient.update: values must not be empty"
      );
    }

    return this.knex(table)
      .where(where)
      .update(values);
  }


  /**
   * Delete rows.
   *
   * Returns deleted row count.
   */
  async delete(table, where = {}) {
    this.ensureConnected("delete");

    if (!where || Object.keys(where).length === 0) {
      throw new Error(
        "DBClient.delete: where clause must not be empty"
      );
    }

    return this.knex(table)
      .where(where)
      .del();
  }
}


module.exports = DBClient;