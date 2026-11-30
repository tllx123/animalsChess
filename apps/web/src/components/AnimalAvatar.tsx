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
    <img
      src={animal.image}
      alt={animal.name}
      loading="lazy"
      draggable={false}
      onError={() => setImgFailed(true)}
      className={`object-contain drop-shadow-xs select-none ${className}`}
    />
  );
}
