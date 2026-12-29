export function createQueryKeys<const Scope extends string>(scope: Scope) {
  return {
    all: [scope] as const,
    lists: () => [scope, 'list'] as const,
    list: (params: object = {}) => [scope, 'list', params] as const,
    details: () => [scope, 'detail'] as const,
    detail: (id: number) => [scope, 'detail', id] as const,
  };
}
