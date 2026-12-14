import {FezType} from '#src/Enums/FezType';
import {QuartermasterCategory} from '#src/Enums/QuartermasterCategory';
import {
  decodeQuery,
  decodeQueryField,
  QueryDecodingError,
  queryFieldParser,
  safeDecodeQuery,
  splitQueryString,
} from '#src/Libraries/Network/QueryDecoding';
import {FezJoinedQuerySchema, QuartermasterListQuerySchema} from '#src/Structs/QueryStructs';

describe('splitQueryString', () => {
  it('collects a repeated key into an array and a bare key into an empty string', () => {
    expect(splitQueryString('type=open&type=closed&favorite&search=a%20b')).toEqual({
      type: ['open', 'closed'],
      favorite: '',
      search: 'a b',
    });
  });
});

describe('decodeQuery', () => {
  it('reads numbers, booleans and enums into their typed values', () => {
    expect(decodeQuery(QuartermasterListQuerySchema, {category: 'need', mine: '1', start: '20'})).toEqual({
      category: QuartermasterCategory.need,
      mine: true,
      start: 20,
    });
  });

  it('keeps a numeric-looking string a string', () => {
    expect(decodeQuery(QuartermasterListQuerySchema, {search: '123'})).toEqual({search: '123'});
  });

  it('reads Vapor boolean forms in any case, and a bare flag as true', () => {
    expect(decodeQueryField(QuartermasterListQuerySchema, 'mine', 'TRUE')).toBe(true);
    expect(decodeQueryField(QuartermasterListQuerySchema, 'mine', 'on')).toBe(true);
    expect(decodeQueryField(QuartermasterListQuerySchema, 'mine', '0')).toBe(false);
    expect(decodeQueryField(QuartermasterListQuerySchema, 'mine', '')).toBe(true);
  });

  it('reads an array field from every repeat of the key, and from a single value', () => {
    expect(decodeQuery(FezJoinedQuerySchema, {type: ['open', 'closed']}).type).toEqual([FezType.open, FezType.closed]);
    expect(decodeQuery(FezJoinedQuerySchema, {type: 'open'}).type).toEqual([FezType.open]);
  });

  it('rejects a malformed value like Swiftarr does', () => {
    expect(() => decodeQuery(QuartermasterListQuerySchema, {start: 'abc'})).toThrow(QueryDecodingError);
    expect(() => decodeQuery(QuartermasterListQuerySchema, {mine: 'maybe'})).toThrow(QueryDecodingError);
    expect(() => decodeQuery(QuartermasterListQuerySchema, {category: 'Need'})).toThrow(QueryDecodingError);
    expect(() => decodeQuery(FezJoinedQuerySchema, {type: ['open', 'private']})).toThrow(QueryDecodingError);
    expect(safeDecodeQuery(QuartermasterListQuerySchema, {start: '1.x'})).toBeUndefined();
  });

  it('passes through a key the DTO does not declare', () => {
    expect(decodeQuery(QuartermasterListQuerySchema, {other: 'x'})).toEqual({other: 'x'});
  });
});

describe('queryFieldParser', () => {
  it('decodes one field, and gives undefined for a value it cannot read', () => {
    const parseMine = queryFieldParser(QuartermasterListQuerySchema, 'mine');
    expect(parseMine('true')).toBe(true);
    expect(parseMine('nope')).toBeUndefined();
    expect(parseMine(undefined)).toBeUndefined();
  });
});
