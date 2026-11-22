import type { JSONType, SchemaObject } from 'ajv';

declare global {
  namespace PrismaJson {
    type ResourcePayload = { [property: string]: unknown };
    type ResourcePayloadPropertySchema = SchemaObject & {
      /** A reference can be nullable, e.g. `type: ['string', 'null']`. */
      type: JSONType | JSONType[];
      'x-type'?: string;
    };

    type ResourcePayloadSchema = SchemaObject & {
      properties: {
        [property: string]: ResourcePayloadPropertySchema;
      };
    };
  }
}
