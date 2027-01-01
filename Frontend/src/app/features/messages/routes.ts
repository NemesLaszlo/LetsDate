import { Routes } from '@angular/router';
import copy from '@material-symbols/svg-400/outlined/content_copy.svg';
import send from '@material-symbols/svg-400/outlined/send.svg';
import { provideIcons } from '../../shared/icons';
import { ConversationPage } from './conversation-page';
import { MessagesPage } from './messages-page';

export default [
  {
    path: '',
    title: 'Messages',
    component: MessagesPage,
    providers: [provideIcons({ copy, send })],
    children: [{ path: ':conversationId', component: ConversationPage, data: { fill: true } }],
  },
] satisfies Routes;
