// model.test.js

"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const DBClient = require("../lib/db");
const Model = require("../lib/model");
const { Schema, ValidationError } = require("turbo-schema");

function createConfig() {
  return {
    client: "sqlite3",
    connection: {
      filename: ":memory:",
    },
    useNullAsDefault: true,
  };
}

test("Model", async (t) => {
  let client;
  let schema;
  let model;

  t.beforeEach(async () => {
    client = new DBClient();
    await client.connect(createConfig());

    await client.knex.schema.createTable("users", (tbl) => {
      tbl.increments("id").primary();
      tbl.string("name");
      tbl.integer("age");
    });

    schema = new Schema({
      name: {
        type: "string",
        required: true,
      },
      age: {
        type: "integer",
        min: 0,
      },
    });

    model = new Model({
      client,
      table: "users",
      schema,
    });
  });

  t.afterEach(async () => {
    await client.disconnect();
  });

  await t.test("constructor requires client", () => {
    assert.throws(() => new Model({ table: "users" }), /Model requires client/);
  });

  await t.test("constructor requires table", () => {
    assert.throws(() => new Model({ client }), /Model requires table/);
  });

  await t.test("insert stores and returns row", async () => {
    const row = await model.insert({
      name: "Alice",
      age: 30,
    });

    assert.equal(row.id, 1);
    assert.equal(row.name, "Alice");
    assert.equal(row.age, 30);
  });

  await t.test("insert validates schema", async () => {
    await assert.rejects(
      () =>
        model.insert({
          age: 10,
        }),
      ValidationError,
    );
  });

  await t.test("find returns matching rows", async () => {
    await model.insert({
      name: "Alice",
      age: 30,
    });

    await model.insert({
      name: "Bob",
      age: 40,
    });

    const rows = await model.find({
      name: "Bob",
    });

    assert.equal(rows.length, 1);
    assert.equal(rows[0].name, "Bob");
  });

  await t.test("update modifies existing row", async () => {
    await model.insert({
      name: "Alice",
      age: 30,
    });

    const rows = await model.update({ name: "Alice" }, { age: 35 });

    assert.equal(rows.length, 1);

    // FIX: removed incorrect double indexing
    assert.equal(rows[0].age, 35);
  });

  await t.test("update returns empty array when no rows match", async () => {
    const rows = await model.update({ name: "Nobody" }, { age: 99 });

    assert.deepEqual(rows, []);
  });

  await t.test("update validates merged row", async () => {
    await model.insert({
      name: "Alice",
      age: 20,
    });

    await assert.rejects(
      () => model.update({ name: "Alice" }, { age: -1 }),
      ValidationError,
    );
  });

  await t.test("delete removes matching rows", async () => {
    await model.insert({
      name: "Alice",
      age: 30,
    });

    const count = await model.delete({
      name: "Alice",
    });

    assert.equal(count, 1);

    const rows = await model.find();

    assert.equal(rows.length, 0);
  });

  await t.test("delete returns zero when nothing matches", async () => {
    const count = await model.delete({
      name: "Nobody",
    });

    assert.equal(count, 0);
  });

  await t.test("beforeInsert and afterInsert hooks execute", async () => {
    let before = false;
    let after = false;

    class TestModel extends Model {
      async beforeInsert(data) {
        before = true;
        data.name = data.name.toUpperCase();
      }

      async afterInsert(row) {
        after = true;
        row.afterRan = true;
      }
    }

    const m = new TestModel({
      client,
      table: "users",
      schema,
    });

    const row = await m.insert({
      name: "Alice",
      age: 30,
    });

    assert.equal(before, true);
    assert.equal(after, true);
    assert.equal(row.name, "ALICE");
    assert.equal(row.afterRan, true);
  });

  await t.test("beforeUpdate and afterUpdate hooks execute", async () => {
    let before = false;
    let after = false;

    class TestModel extends Model {
      async beforeUpdate(oldRow, changes) {
        before = true;
        assert.equal(oldRow.name, "Alice");
        assert.equal(changes.age, 31);
      }

      async afterUpdate(rows) {
        after = true;
        assert.equal(rows[0].age, 31);
      }
    }

    const m = new TestModel({
      client,
      table: "users",
      schema,
    });

    await m.insert({
      name: "Alice",
      age: 30,
    });

    await m.update({ name: "Alice" }, { age: 31 });

    assert.equal(before, true);
    assert.equal(after, true);
  });

  await t.test("beforeDelete and afterDelete hooks execute", async () => {
    let before = false;
    let after = false;

    class TestModel extends Model {
      async beforeDelete(rows) {
        before = true;
        assert.equal(rows.length, 1);
      }

      async afterDelete(rows) {
        after = true;
        assert.equal(rows.length, 1);
      }
    }

    const m = new TestModel({
      client,
      table: "users",
      schema,
    });

    await m.insert({
      name: "Alice",
      age: 30,
    });

    const count = await m.delete({
      name: "Alice",
    });

    assert.equal(count, 1);
    assert.equal(before, true);
    assert.equal(after, true);
  });
});
