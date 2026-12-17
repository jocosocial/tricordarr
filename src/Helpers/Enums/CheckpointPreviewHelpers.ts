import {CheckpointPreview} from '#src/Enums/CheckpointPreview';

/**
 * Every preview, in the order the developer list shows them. Listed explicitly so the display
 * order doesn't depend on enum declaration order.
 */
const getAll = (): CheckpointPreview[] => [
  CheckpointPreview.loggedIn,
  CheckpointPreview.preRegistration,
  CheckpointPreview.disabledFeature,
  CheckpointPreview.kraken,
  CheckpointPreview.maintenanceMode,
  CheckpointPreview.noAccess,
  CheckpointPreview.experiments,
  CheckpointPreview.diningDisclaimer,
];

/**
 * Checkpoint that renders this preview.
 */
const getTitle = (preview: CheckpointPreview): string => {
  switch (preview) {
    case CheckpointPreview.loggedIn:
      return 'LoggedInScreen';
    case CheckpointPreview.preRegistration:
      return 'PreRegistrationScreen';
    case CheckpointPreview.disabledFeature:
      return 'DisabledFeatureScreen';
    case CheckpointPreview.kraken:
      return 'DisabledFeatureScreen (Kraken)';
    case CheckpointPreview.maintenanceMode:
      return 'MaintenanceModeScreen';
    case CheckpointPreview.noAccess:
      return 'NoAccessScreen';
    case CheckpointPreview.experiments:
      return 'ExperimentsScreen';
    case CheckpointPreview.diningDisclaimer:
      return 'DiningDisclaimerScreen';
  }
};

/**
 * What the checkpoint blocks on, and which view it renders when it does.
 */
const getDescription = (preview: CheckpointPreview): string => {
  switch (preview) {
    case CheckpointPreview.loggedIn:
      return 'Shown to logged out users. Renders NotLoggedInView.';
    case CheckpointPreview.preRegistration:
      return 'Shown while the server is in pre-registration mode. Renders PreRegistrationView.';
    case CheckpointPreview.disabledFeature:
      return 'Shown when a feature is disabled for this app. Renders DisabledView.';
    case CheckpointPreview.kraken:
      return 'Shown on iOS when a feature is only available in The Kraken. Renders KrakenView.';
    case CheckpointPreview.maintenanceMode:
      return 'Shown when the server restricts access below your access level. Renders MaintenanceModeView.';
    case CheckpointPreview.noAccess:
      return 'Shown when you lack a required privilege or role. Renders NoAccessView.';
    case CheckpointPreview.experiments:
      return 'Shown while experiments are not enabled. Renders ExperimentsView.';
    case CheckpointPreview.diningDisclaimer:
      return 'Shown until the dining menus disclaimer is accepted. Renders DiningDisclaimerView.';
  }
};

/**
 * Display helpers for the developer Checkpoints previews.
 */
export const CheckpointPreviewHelpers = {
  getAll,
  getTitle,
  getDescription,
} as const;
