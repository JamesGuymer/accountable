/**
 * The fields that differ from the record a form was opened with, or all of them for a new record. An edit sends only
 * these, so it can't undo a change made somewhere else since.
 */
export const changes = <Fields extends object>(
  record: Partial<Record<keyof Fields, unknown>> | undefined,
  fields: Fields,
) => Object.fromEntries(Object.entries(fields).filter(([name, value]) => value !== record?.[name as keyof Fields]))
