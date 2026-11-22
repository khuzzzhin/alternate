import type { Ajv } from 'ajv';

export function validateResourcePayload(
  ajv: Ajv,
  schema: PrismaJson.ResourcePayloadSchema | null,
  payload: PrismaJson.ResourcePayload,
) {
  if (!schema) return;

  const validate = ajv.compile(schema);
  if (!validate(payload)) throw validate.errors;
}
