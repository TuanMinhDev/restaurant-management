import { useQuery } from '@tanstack/react-query';
import { addressApi } from '../api/address.api';
import { addressKeys } from '../api/address.keys';

export const useAddresses = () => useQuery({ queryKey: addressKeys.lists(), queryFn: addressApi.list });
