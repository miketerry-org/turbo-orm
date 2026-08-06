"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const DBClient = require("../lib/db");

function createConfig() {
  return {
    client: "sqlite3",

    connection: {
      filename: ":memory:",
    },

    useNullAsDefault: true,
  };
}

test("Client integration tests (SQLite in-memory)", async (t) => {
  let client;

  t.beforeEach(async () => {
    client = new DBClient();

    await client.connect(createConfig());

    await client.knex.schema.createTable("users", (table) => {
      table.increments("id").primary();
      table.string("name");
      table.integer("age");
    });
  });

  t.afterEach(async () => {
    await client.disconnect();
  });


  await t.test("connect initializes knex", () => {
    assert.ok(client.knex);
  });


  await t.test("disconnect clears knex", async () => {
    await client.disconnect();

    assert.equal(client.knex, null);
  });


  await t.test("insert returns inserted row", async () => {
    const row = await client.insert("users", {
      name: "Alice",
      age: 30,
    });

    assert.equal(row.id, 1);
    assert.equal(row.name, "Alice");
    assert.equal(row.age, 30);
  });


  await t.test("insert throws on empty values", async () => {
    await assert.rejects(
      () => client.insert("users", {}),
      /values must not be empty/,
    );
  });


  await t.test("insert throws when not connected", async () => {
    await client.disconnect();

    await assert.rejects(
      () =>
        client.insert("users", {
          name: "Alice",
        }),
      /not connected/,
    );
  });


  await t.test("find returns all rows", async () => {
    await client.knex("users").insert([
      {
        name: "A",
        age: 10,
      },
      {
        name: "B",
        age: 20,
      },
    ]);

    const rows = await client.find("users");

    assert.equal(rows.length, 2);
  });


  await t.test("find with where clause", async () => {
    await client.knex("users").insert([
      {
        name: "A",
        age: 10,
      },
      {
        name: "B",
        age: 20,
      },
    ]);

    const rows = await client.find(
      "users",
      {
        name: "A",
      },
    );

    assert.equal(rows.length, 1);
    assert.equal(rows[0].name, "A");
  });


  await t.test("find supports select columns", async () => {
    await client.knex("users").insert({
      name: "A",
      age: 10,
    });

    const rows = await client.find(
      "users",
      {},
      {
        columns: ["name"],
      },
    );

    assert.equal(rows[0].name, "A");
    assert.equal(rows[0].age, undefined);
  });


  await t.test("find supports orderBy", async () => {
    await client.knex("users").insert([
      {
        name: "A",
        age: 50,
      },
      {
        name: "B",
        age: 10,
      },
    ]);

    const rows = await client.find(
      "users",
      {},
      {
        orderBy: [
          {
            column: "age",
            direction: "asc",
          },
        ],
      },
    );

    assert.equal(rows[0].age, 10);
  });


  await t.test("find supports limit", async () => {
    await client.knex("users").insert([
      {
        name: "A",
      },
      {
        name: "B",
      },
      {
        name: "C",
      },
    ]);

    const rows = await client.find(
      "users",
      {},
      {
        limit: 2,
      },
    );

    assert.equal(rows.length, 2);
  });


  await t.test("find supports offset", async () => {
    await client.knex("users").insert([
      {
        name: "A",
      },
      {
        name: "B",
      },
      {
        name: "C",
      },
    ]);

    const rows = await client.find(
      "users",
      {},
      {
        orderBy: [
          {
            column: "id",
            direction: "asc",
          },
        ],
        offset: 1,
      },
    );

    assert.equal(rows[0].name, "B");
  });


  await t.test("update modifies rows", async () => {
    await client.knex("users").insert({
      name: "A",
      age: 1,
    });

    const count = await client.update(
      "users",
      {
        name: "A",
      },
      {
        age: 99,
      },
    );

    assert.equal(count, 1);

    const rows = await client.find(
      "users",
      {
        name: "A",
      },
    );

    assert.equal(rows[0].age, 99);
  });


  await t.test("update throws on empty where", async () => {
    await assert.rejects(
      () =>
        client.update(
          "users",
          {},
          {
            age: 1,
          },
        ),
      /where clause must not be empty/,
    );
  });


  await t.test("update throws on empty values", async () => {
    await assert.rejects(
      () =>
        client.update(
          "users",
          {
            name: "A",
          },
          {},
        ),
      /values must not be empty/,
    );
  });


  await t.test("delete removes rows", async () => {
    await client.knex("users").insert([
      {
        name: "A",
      },
      {
        name: "B",
      },
    ]);

    const count = await client.delete(
      "users",
      {
        name: "A",
      },
    );

    assert.equal(count, 1);

    const rows = await client.find("users");

    assert.equal(rows.length, 1);
  });


  await t.test("delete throws on empty where", async () => {
    await assert.rejects(
      () =>
        client.delete(
          "users",
          {},
        ),
      /where clause must not be empty/,
    );
  });
});