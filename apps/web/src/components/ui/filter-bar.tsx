import { Group, type GroupProps } from '@mantine/core';
import classes from './filter-bar.module.css';

export const FilterBar = (props: GroupProps) => <Group mb="md" gap="sm" className={classes.bar} {...props} />;
