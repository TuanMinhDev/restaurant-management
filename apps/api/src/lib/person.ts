export const personSelect = { select: { id: true, fullName: true } } as const;

export const toPerson = ({ id, fullName }: { id: number; fullName: string }) => ({ id, name: fullName });
