import { createDomainMutations } from '@/hooks/create-domain-mutations';
import { INVENTORY_KEYS } from '../api/inventory.keys';

export const { useDomainMutation: useInventoryMutation, useDomainFormMutation: useInventoryFormMutation } =
  createDomainMutations(INVENTORY_KEYS);
