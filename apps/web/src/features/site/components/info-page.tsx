import { Container, Text, Title } from '@mantine/core';
import type { ReactNode } from 'react';
import { Mascot } from '@/components/brand/mascot';
import classes from './info-page.module.css';

interface InfoPageProps {
  title: string;
  lead: string;
  children: ReactNode;
}

export function InfoPage({ title, lead, children }: InfoPageProps) {
  return (
    <>
      <section className={classes.hero}>
        <Container size="lg" className={classes.heroContent}>
          <div>
            <Title order={1} fz={{ base: 30, sm: 42 }} lh={1.15}>
              {title}
            </Title>
            <Text fz={17} mt={8} maw={560}>
              {lead}
            </Text>
          </div>
          <Mascot size={150} />
        </Container>
      </section>
      <Container size="lg" py="xl" className={classes.body}>
        {children}
      </Container>
    </>
  );
}
