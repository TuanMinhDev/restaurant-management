import { kitchenKeys } from '@/features/kitchen/api/kitchen.keys';
import { orderKeys } from '@/features/orders/api/order.keys';
import { createDomainMutations } from '@/hooks/create-domain-mutations';
import { SERVICE_KEYS } from '../api/service.keys';

export const { useDomainMutation: useServiceMutation, useDomainFormMutation: useServiceFormMutation } =
  createDomainMutations([...SERVICE_KEYS, orderKeys.all, kitchenKeys.all]);
