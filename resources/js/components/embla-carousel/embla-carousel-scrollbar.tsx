
import React, { useCallback, useEffect, useState } from 'react';
import type { EmblaCarouselType } from 'embla-carousel';

type UseScrollBarType = {
    value: number;
    onScrollBarChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
};

export const useScrollBar = (emblaApi: EmblaCarouselType | undefined): UseScrollBarType => {
    const [value, setValue] = useState(0);

    const onScroll = useCallback((api: EmblaCarouselType) => {
        setValue(api.scrollProgress());
    }, []);

    const scrollToProgress = useCallback(
        (progress: number) => {
            if (!emblaApi) return;

            const snapList = emblaApi.scrollSnapList();
            const lastSnap = snapList.length - 1;

            if (lastSnap < 1) return;

            const progressLimitado = Math.min(Math.max(progress, 0), 1);
            const snapIndex = Math.round(progressLimitado * lastSnap);

            emblaApi.scrollTo(snapIndex);
        },
        [emblaApi]
    );

    const onScrollBarChange = useCallback(
        (event: React.ChangeEvent<HTMLInputElement>) => {
            const newProgress = Number(event.target.value);

            setValue(newProgress);
            scrollToProgress(newProgress);
        },
        [scrollToProgress]
    );

    useEffect(() => {
        if (!emblaApi) return;

        onScroll(emblaApi);

        emblaApi.on('scroll', onScroll);
        emblaApi.on('reInit', onScroll);

        return () => {
            emblaApi.off('scroll', onScroll);
            emblaApi.off('reInit', onScroll);
        };
    }, [emblaApi, onScroll]);

    return {
        value,
        onScrollBarChange,
    };
};

type PropType = {
    value: number;
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
};

export const ScrollBar = ({ value, onChange }: PropType) => {
    return (
        <input
            className="embla__scrollbar"
            onChange={onChange}
            type="range"
            min="0"
            max="1"
            step="0.001"
            value={value}
            aria-label="Navegar pelo carrossel"
        />
    );
};
