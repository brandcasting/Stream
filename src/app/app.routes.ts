import { Routes } from '@angular/router';
import { Home } from './home/home';
import { Player } from './player/player';

export const routes: Routes = [
  {
    path: '',
    component: Home,
  },
  {
    path: ':target',
    component: Player,
  },
];
