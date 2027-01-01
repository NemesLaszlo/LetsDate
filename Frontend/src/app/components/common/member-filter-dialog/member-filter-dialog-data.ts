import { MemberFilterOptionsService } from '@services/members/member-filter-options.service';
import { MemberFilter } from '../../../api/members-api';

export interface MemberFilterDialogData {
  filter: MemberFilter;
  /** That of the page, which may still be loading. */
  options: MemberFilterOptionsService;
}
