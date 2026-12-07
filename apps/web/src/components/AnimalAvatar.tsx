import { useState } from 'react';
import { getAnimalDef } from '@animal-monopoly/shared';

interface AnimalAvatarProps {
  animalId: string;
  className?: string;
  emojiClassName?: string;
}

export function AnimalAvatar({
  animalId,
  className = 'h-10 w-10',
  emojiClassName = 'text-2xl',
}: AnimalAvatarProps) {
  const animal = getAnimalDef(animalId);
  const [imgFailed, setImgFailed] = useState(false);

  if (!animal.image || imgFailed) {
    return (
      <span className={`inline-flex items-center justify-center leading-none ${emojiClassName}`}>
        {animal.emoji}
      </span>
    );
  }

  return (
    // <picture> 让现代浏览器优先取 1/5 体积的 WebP，老浏览器自动回退 PNG，加载失败回退 emoji
    <picture className="contents">
      {animal.imageWebp ? <source srcSet={animal.imageWebp} type="image/webp" /> : null}
      <img
        src={animal.image}
        alt={animal.name}
        loading="lazy"
        draggable={false}
        onError={() => setImgFailed(true)}
        className={`object-contain drop-shadow-xs select-none ${className}`}
      />
    </picture>
  );
}
