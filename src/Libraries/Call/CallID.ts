/** Whether two IDs name the same call. CallKit gives UUIDs in lowercase and the server in uppercase. */
export const isSameCall = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();
