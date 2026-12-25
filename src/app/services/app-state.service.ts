import { Injectable, signal } from '@angular/core';

/**
 * Shared lightweight UI state for loader completion and global readiness.
 */
@Injectable({ providedIn: 'root' })
export class AppStateService {
  readonly isLoaded = signal(false);
  readonly loaderProgress = signal(0);
}