import type { Ajv } from 'ajv';

export function validateResourcePayload(
  ajv: Ajv,
  schema: PrismaJson.ResourcePayloadSchema,
  payload: PrismaJson.ResourcePayload,
) {
  const validate = ajv.compile(schema);
  if (!validate(payload)) throw validate.errors;
}
