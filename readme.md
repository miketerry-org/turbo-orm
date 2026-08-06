# 📦 turbo-orm

**Turbo-ORM** is a lightweight ORM for Node.js built on top of Knex.

It provides a minimal, composable set of tools for working with relational databases:

- Database client abstraction
- Schema validation
- Model layer
- Lifecycle hooks

Turbo-ORM avoids heavy abstractions and keeps Knex visible while adding structure where it matters.

---

# ✨ Features

- Lightweight ORM built on top of Knex
- Schema validation with:
  - Type checking
  - Coercion
  - Defaults
  - Enums
  - Patterns
  - Min/max constraints
- Lifecycle hooks:
  - `beforeInsert`
  - `afterInsert`
  - `beforeUpdate`
  - `afterUpdate`
  - `beforeDelete`
  - `afterDelete`
- Simple Model abstraction over database tables
- Predictable CRUD operations
- Fully testable architecture
- No code generation
- No hidden magic

---

# 📦 Installation

```bash
npm install turbo-orm