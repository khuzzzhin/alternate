import type { Collection } from '@prisma/client';

type ResourcePayload = PrismaJson.ResourcePayload;

interface ResourceRelationInput {
  name: string;
  targetResourceId: string;
}

interface SplitResourcePayloadResult {
  /** Payload containing literal properties only. */
  payload: ResourcePayload;
  /** Reference properties extracted from the payload, ready to be stored as relation rows. */
  relations: ResourceRelationInput[];
}

function isReferenceProperty(propertySchema: { 'x-type'?: string }) {
  return propertySchema['x-type'] === 'resource';
}

/**
 * Returns the names of the collection schema properties that point at another resource.
 */
function getResourceReferenceNames(schema: Collection['schema']): string[] {
  if (!schema?.properties) return [];

  return Object.entries(schema.properties)
    .filter(([, propertySchema]) => isReferenceProperty(propertySchema))
    .map(([name]) => name);
}

/**
 * Splits a resource payload into literal values and references.
 *
 * References are stored exclusively as `ResourceRelation` rows, so they must not be
 * written to `Resource.payload`. An explicit `null` is kept in the payload (without a
 * relation row) so reading the resource back keeps the same shape.
 */
export function splitResourcePayload(
  payload: ResourcePayload,
  schema: Collection['schema'],
): SplitResourcePayloadResult {
  const referenceNames = new Set(getResourceReferenceNames(schema));

  const result: SplitResourcePayloadResult = { payload: {}, relations: [] };

  for (const [name, value] of Object.entries(payload)) {
    if (!referenceNames.has(name)) {
      result.payload[name] = value;
      continue;
    }

    if (value === null) {
      result.payload[name] = null;
      continue;
    }

    if (value === undefined) continue;

    if (typeof value !== 'string') {
      throw new Error(`Resource reference "${name}" must be a string resource id`);
    }

    result.relations.push({ name, targetResourceId: value });
  }

  return result;
}
