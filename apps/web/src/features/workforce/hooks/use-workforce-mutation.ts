import { createDomainMutations } from '@/hooks/create-domain-mutations';
import { WORKFORCE_KEYS } from '../api/workforce.keys';

export const { useDomainMutation: useWorkforceMutation, useDomainFormMutation: useWorkforceFormMutation } =
  createDomainMutations(WORKFORCE_KEYS);
