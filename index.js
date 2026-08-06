// index.js:

"use strict";

/**
 * Package entry point
 *
 * Exposes the core abstractions:
 * - Client (database access layer)
 * - Model (data + business logic layer)
 * - Schema (validation layer)
 */

const DBClient = require("./lib/db");
const Model = require("./lib/model");
const {Schema, ValidationError} = require("./lib/schema");

/**
 * Core exports
 */
module.exports = {
  // DB layer
  DBClient,

  // ORM-like layer
  Model,

  // Validation layer
	Schema, ValidationError
};
