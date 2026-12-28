import block from '@material-symbols/svg-400/outlined/block.svg';
import children from '@material-symbols/svg-400/outlined/child_care.svg';
import report from '@material-symbols/svg-400/outlined/flag.svg';
import height from '@material-symbols/svg-400/outlined/height.svg';
import drinking from '@material-symbols/svg-400/outlined/local_bar.svg';
import more from '@material-symbols/svg-400/outlined/more_vert.svg';
import pets from '@material-symbols/svg-400/outlined/pets.svg';
import education from '@material-symbols/svg-400/outlined/school.svg';
import lookingFor from '@material-symbols/svg-400/outlined/search.svg';
import smoking from '@material-symbols/svg-400/outlined/smoking_rooms.svg';
import languages from '@material-symbols/svg-400/outlined/translate.svg';
import work from '@material-symbols/svg-400/outlined/work.svg';
import { MemberFacts } from '../../api/members-api';
import { registerIcons } from '../icons';

const facts: Record<keyof MemberFacts, string> = {
  heightCm: height,
  work,
  education,
  lookingFor,
  drinking,
  smoking,
  children,
  pets,
  languages,
};

/**
 * For the constructors of the parts of a profile. Several features show them, and the frame should not load their icons before
 * one does. An icon of a fact is called `fact-` and the name of the fact.
 */
export function registerProfileIcons(): void {
  const named = Object.entries(facts).map(([part, svg]) => [`fact-${part}`, svg]);
  registerIcons({ block, more, report, ...Object.fromEntries(named) });
}
