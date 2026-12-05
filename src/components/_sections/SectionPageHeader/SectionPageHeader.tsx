import { TitleWithDesc } from '@/components/TitleWithDesc';
import { ISectionPageHeader } from '@/types/sections';

interface ISectionPageHeaderProps {
  section: ISectionPageHeader;
}

export const SectionPageHeader = ({ section }: ISectionPageHeaderProps) => {
  return (
    <TitleWithDesc
      title={section.title}
      description={section.description}
      // To jest nagłówek całej strony, nie jednej z jej sekcji. TitleWithDesc
      // domyślnie wypisuje h2 i nikt tego tutaj nie nadpisywał, więc /marki,
      // /kontakt i najczęstsze pytania szły do wyszukiwarki bez żadnego h1 —
      // bez zdania, które nazywa, o czym jest ta strona. Wygląd się nie
      // zmienia, bo rozmiar bierze się z wariantu, a nie ze znacznika.
      titleProps={{ tag: 'h1' }}
    />
  );
};
