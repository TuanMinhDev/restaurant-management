import type { BranchOffer, PublicBranch } from '@restaurant/shared';
import { normalizeText } from '@/lib/normalize-text';
import { getBranchStatus } from './branch-status';

export interface BranchChoice {
  branch: PublicBranch;
  subtotal: number | null;
  missingNames: string[];
  isActive: boolean;
  isReady: boolean;
}

const getRank = ({ isActive, missingNames }: BranchChoice) => (isActive ? missingNames.length : Infinity);

export function buildBranchChoices(
  branches: PublicBranch[],
  offers: BranchOffer[] | undefined,
  items: { productName: string }[],
): BranchChoice[] {
  const offersByBranch = new Map(offers?.map((offer) => [offer.branchId, offer]));
  return branches
    .map((branch) => {
      const offer = offersByBranch.get(branch.id);
      const names = offer?.missingIndexes.flatMap((index) => items[index]?.productName ?? []) ?? [];
      const { isActive } = getBranchStatus(branch);
      return {
        branch,
        subtotal: offer?.subtotal ?? null,
        missingNames: [...new Set(names)],
        isActive,
        isReady: isActive && offer?.missingIndexes.length === 0,
      };
    })
    .sort((a, b) => (getRank(a) === getRank(b) ? 0 : getRank(a) - getRank(b)));
}

export function searchBranchChoices(choices: BranchChoice[], search: string) {
  const words = normalizeText(search).split(/\s+/);
  return choices.filter(({ branch }) => {
    const content = normalizeText(`${branch.name} ${branch.address} ${branch.deliveryArea ?? ''}`);
    return words.every((word) => content.includes(word));
  });
}
