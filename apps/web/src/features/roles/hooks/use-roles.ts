import { useQuery } from '@tanstack/react-query';
import { roleApi } from '../api/role.api';
import { roleKeys } from '../api/role.keys';

export const useRoles = () => useQuery({ queryKey: roleKeys.lists(), queryFn: roleApi.list });

export const useRoleOptions = () => useQuery({ queryKey: roleKeys.options(), queryFn: roleApi.listOptions });
