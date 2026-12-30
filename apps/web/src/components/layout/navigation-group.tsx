import { Box, Collapse, Group, NavLink, Text, UnstyledButton } from '@mantine/core';
import { IconChevronDown } from '@tabler/icons-react';
import Link from 'next/link';
import { useState } from 'react';
import type { NavigationSection } from '@/config/navigation';
import classes from './dashboard-shell.module.css';

interface NavigationGroupProps extends NavigationSection {
  pathname: string;
  onNavigate: () => void;
}

export function NavigationGroup({ label, items, pathname, onNavigate }: NavigationGroupProps) {
  const hasActiveItem = items.some(({ href }) => href === pathname);
  const [isOpen, setIsOpen] = useState<boolean | null>(null);
  const isExpanded = isOpen ?? hasActiveItem;
  return (
    <Box mb="xs">
      <UnstyledButton
        className={classes.group}
        w="100%"
        px="sm"
        py={10}
        aria-expanded={isExpanded}
        onClick={() => setIsOpen(!isExpanded)}
      >
        <Group justify="space-between" wrap="nowrap">
          <Text size="xs" fw={600}>
            {label}
          </Text>
          <IconChevronDown
            size={14}
            style={{ transform: isExpanded ? undefined : 'rotate(-90deg)', transition: 'transform 150ms' }}
          />
        </Group>
      </UnstyledButton>
      <Collapse expanded={isExpanded}>
        {items.map(({ label: itemLabel, href, icon: Icon }) => (
          <NavLink
            key={href}
            component={Link}
            href={href}
            label={itemLabel}
            leftSection={<Icon size={18} stroke={1.75} />}
            active={pathname === href}
            onClick={onNavigate}
            className={classes.link}
          />
        ))}
      </Collapse>
    </Box>
  );
}
