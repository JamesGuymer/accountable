"""Alembic's setup. It runs on the connection it's handed, and with none it prints the statements for Postgres."""

from alembic import context

connection = context.config.attributes.get("connection")
if connection is None:
    context.configure(dialect_name="postgresql")
else:
    context.configure(connection=connection)

with context.begin_transaction():
    context.run_migrations()
