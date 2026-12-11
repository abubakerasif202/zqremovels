import pages from '../.generated/specialist-clearance.json';

type ClearanceNode = string | {
  readonly tag: string;
  readonly id?: string;
  readonly href?: string;
  readonly quote?: boolean;
  readonly children: readonly ClearanceNode[];
};

type SpecialistPage = {
  readonly slug: string;
  readonly canonical: string;
  readonly label: string;
  readonly title: string;
  readonly description: string;
  readonly nodes: readonly ClearanceNode[];
};

export const specialistClearancePages: readonly SpecialistPage[] = pages;
export type { ClearanceNode };
