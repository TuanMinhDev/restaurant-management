'use client';

import { Button, Text, Title } from '@mantine/core';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ProductImage } from './product-image';
import classes from './promo-carousel.module.css';

const AUTO_ADVANCE_MS = 6000;

export interface PromoSlide {
  tone: 'sea' | 'sun' | 'night';
  eyebrow: string;
  title: string;
  text: string;
  action: string;
  href: string;
  imageUrl: string | null;
}

export function PromoCarousel({ slides }: { slides: PromoSlide[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const show = (index: number) => {
    const track = trackRef.current;
    track?.scrollTo({ left: track.clientWidth * index, behavior: 'smooth' });
  };

  useEffect(() => {
    const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isPaused || isStill || slides.length < 2) return;
    const timer = window.setInterval(() => show((activeIndex + 1) % slides.length), AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [activeIndex, isPaused, slides.length]);

  return (
    <section
      className={classes.carousel}
      aria-label="Ưu đãi nổi bật"
      onPointerEnter={() => setIsPaused(true)}
      onPointerLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      <div
        ref={trackRef}
        className={classes.track}
        onScroll={({ currentTarget }) =>
          setActiveIndex(Math.round(currentTarget.scrollLeft / Math.max(currentTarget.clientWidth, 1)))
        }
      >
        {slides.map(({ tone, eyebrow, title, text, action, href, imageUrl }) => (
          <article key={title} className={classes.slide} data-tone={tone}>
            <div className={classes.copy}>
              <Text className={classes.eyebrow}>{eyebrow}</Text>
              <Title order={2} className={classes.title}>
                {title}
              </Title>
              <Text className={classes.text}>{text}</Text>
              <Button component={Link} href={href} variant="white" radius="xl" mt="md" className={classes.action}>
                {action}
              </Button>
            </div>
            <div className={classes.picture}>
              <ProductImage imageUrl={imageUrl} size={320} />
            </div>
          </article>
        ))}
      </div>
      <div className={classes.dots}>
        {slides.map(({ title }, index) => (
          <button
            key={title}
            type="button"
            className={classes.dot}
            aria-label={`Xem ưu đãi ${index + 1}: ${title}`}
            aria-current={index === activeIndex}
            onClick={() => show(index)}
          />
        ))}
      </div>
    </section>
  );
}
