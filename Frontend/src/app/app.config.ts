import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import {
  PreloadAllModules,
  provideRouter,
  TitleStrategy,
  withComponentInputBinding,
  withInMemoryScrolling,
  withNavigationErrorHandler,
  withPreloading,
} from '@angular/router';
import { provideApis } from './api/providers';
import { routes } from './app.routes';
import { showServerError } from './core/guards';
import { errorInterceptor } from './core/http/error-interceptor';
import { PageTitle } from './core/page-title';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideHttpClient(withInterceptors([errorInterceptor])),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
      // The other pages load in the background, so that a lost connection does not stop the navigation.
      withPreloading(PreloadAllModules),
      withNavigationErrorHandler(showServerError),
    ),
    { provide: TitleStrategy, useExisting: PageTitle },
    provideApis(),
  ],
};
