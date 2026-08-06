// model.js:

"use strict";

class Model {
  constructor({ client, table, schema }) {
    if (!client) throw new Error("Model requires client");
    if (!table) throw new Error("Model requires table");

    this.client = client;
    this.table = table;
    this.schema = schema || null;
  }

  // -------------------------
  // Hooks (optional overrides)
  // -------------------------

  async beforeInsert(data) {}

  async afterInsert(row) {}

  async beforeUpdate(oldRow, changes) {}

  async afterUpdate(rows) {}

  async beforeDelete(rows) {}

  async afterDelete(rows) {}

  // -------------------------
  // Validation helper
  // -------------------------

  validate(data, options = {}) {
    if (!this.schema) {
      return data;
    }

    return this.schema.validate(data, options);
  }

  // -------------------------
  // CRUD
  // -------------------------

  async insert(data) {
    // Validate, coerce, apply defaults,
    // and remove unknown fields
    data = this.validate(data);

    await this.beforeInsert(data);

    const row = await this.client.insert(
      this.table,
      data
    );

    await this.afterInsert(row);

    return row;
  }


  async find(where = {}, options = {}) {
    return this.client.find(
      this.table,
      where,
      options
    );
  }


  async update(where, changes) {
    const rows = await this.client.find(
      this.table,
      where
    );

    if (!rows.length) {
      return [];
    }

    const updated = [];

    for (const oldRow of rows) {

      /*
       * Validate the final state of the row.
       *
       * Example:
       * oldRow:
       * {
       *   name: "Mike",
       *   age: 40
       * }
       *
       * changes:
       * {
       *   age: "41"
       * }
       *
       * Schema converts age from string to integer.
       */
      const validated = this.validate({
        ...oldRow,
        ...changes
      });


      /*
       * Extract only fields being changed.
       *
       * This prevents accidentally updating
       * every column in the table.
       */
      const updateData = {};

      for (const key of Object.keys(changes)) {
        updateData[key] = validated[key];
      }


      await this.beforeUpdate(
        oldRow,
        updateData
      );


      await this.client.update(
        this.table,
        {
          id: oldRow.id
        },
        updateData
      );


      const [newRow] =
        await this.client.find(
          this.table,
          {
            id: oldRow.id
          }
        );


      await this.afterUpdate([
        newRow
      ]);


      updated.push(newRow);
    }

    return updated;
  }


  async delete(where) {
    const rows = await this.client.find(
      this.table,
      where
    );

    if (!rows.length) {
      return 0;
    }

    await this.beforeDelete(rows);

    const result =
      await this.client.delete(
        this.table,
        where
      );

    await this.afterDelete(rows);

    return result;
  }
}


module.exports = Model;