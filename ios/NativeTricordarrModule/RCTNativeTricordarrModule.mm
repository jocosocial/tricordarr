//
//  RCTNativeTricordarrModule.mm
//  Tricordarr
//
//  Created by Grant Cohoe on 10/23/25.
//

#import "RCTNativeTricordarrModule.h"
#import <React/RCTBridge.h>
#import <UserNotifications/UserNotifications.h>
#import <TricordarrKit/TricordarrKit-Swift.h>

@implementation RCTNativeTricordarrModule

// Name of the module. This must align with the directory structure and the
// specs/NativeTricordarrModule.ts spec file on the JS side and the
// `.codegenConfig` in package.json.
+ (NSString *)moduleName {
  return @"NativeTricordarrModule";
}

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params {
  auto turboModule =
      std::make_shared<facebook::react::NativeTricordarrModuleSpecJSI>(params);
  // Observed only from here, because emitting before the line above has run would crash.
  NSNotificationCenter *center = NSNotificationCenter.defaultCenter;
  [center removeObserver:self name:@"pushManagerDidChange" object:nil];
  [center addObserver:self
             selector:@selector(pushManagerDidChange)
                 name:@"pushManagerDidChange"
               object:nil];
  [center removeObserver:self name:@"socketStatusDidChange" object:nil];
  [center addObserver:self
             selector:@selector(socketStatusDidChange)
                 name:@"socketStatusDidChange"
               object:nil];
  [center removeObserver:self name:@"keyboardSubmitRequested" object:nil];
  [center addObserver:self
             selector:@selector(keyboardSubmitRequested)
                 name:@"keyboardSubmitRequested"
               object:nil];
  [SocketStatusRelay startObserving];
  return turboModule;
}

- (void)pushManagerDidChange {
  [self emitOnPushManagerChanged];
}

- (void)socketStatusDidChange {
  [self emitOnBackgroundStatusChanged];
}

- (void)keyboardSubmitRequested {
  [self emitOnKeyboardSubmit];
}

- (void)blurTextInImage:(nonnull NSString *)inputFilePath
               callback:(nonnull RCTResponseSenderBlock)callback {
  [ImageBlur blurTextInImage:inputFilePath
                    callback:^(NSArray *_Nonnull results) {
                      callback(results);
                    }];
}

- (void)setAppConfig:(nonnull NSString *)appConfigJson {
  [AppConfig setAppConfigWithAppConfigJson:appConfigJson];
}

- (void)getBackgroundPushManagerStatus:(RCTPromiseResolveBlock)resolve
                                reject:(RCTPromiseRejectBlock)reject {
  NSDictionary *status =
      [Notifications getBackgroundPushManagerStatusDictionary];
  resolve(status);
}

- (void)getForegroundPushProviderStatus:(RCTPromiseResolveBlock)resolve
                                 reject:(RCTPromiseRejectBlock)reject {
  NSDictionary *status =
      [Notifications getForegroundPushProviderStatusDictionary];
  resolve(status);
}

// One entry per synced account, whichever of the extension or the in-app provider runs its socket.
- (void)getWebsocketStatus:(RCTPromiseResolveBlock)resolve
                     reject:(RCTPromiseRejectBlock)reject {
  resolve([Notifications getWebsocketStatusDictionaries]);
}

// The extension and the in-app provider each hold one socket per account in this list, and an
// empty list turns them off.
- (void)syncPushAccounts:(nonnull NSString *)accountsJson {
  [Notifications syncPushAccountsWithAccountsJson:accountsJson];
}

- (void)setPushAccountEnabled:(nonnull NSString *)accountID
                      enabled:(BOOL)enabled {
  NSLog(@"setPushAccountEnabled is a no-op on iOS; JS syncs the full list instead");
}

- (void)startBackgroundService {
  NSLog(@"startBackgroundService is a no-op on iOS");
}

- (void)stopBackgroundService {
  NSLog(@"stopBackgroundService is a no-op on iOS");
}

- (void)showCallNotification:(nonnull NSString *)callID
                   accountID:(nonnull NSString *)accountID
              remoteUsername:(nonnull NSString *)remoteUsername
                 startedAtMs:(double)startedAtMs
                     isMuted:(BOOL)isMuted {
  NSLog(@"showCallNotification is a no-op on iOS; CallKit presents the call");
}

- (void)dismissCallNotification {
  NSLog(@"dismissCallNotification is a no-op on iOS");
}

- (void)cancelContentNotification:(nonnull NSString *)accountID
                        contentID:(nonnull NSString *)contentID {
  [Notifications cancelContentNotificationWithAccountID:accountID
                                              contentID:contentID];
}

- (void)cancelSecondaryNotifications:(nonnull NSString *)accountID
                  secondaryContentID:(nonnull NSString *)secondaryContentID {
  [Notifications cancelSecondaryNotificationsWithAccountID:accountID
                                        secondaryContentID:secondaryContentID];
}

- (void)getNotificationLog:(RCTPromiseResolveBlock)resolve
                     reject:(RCTPromiseRejectBlock)reject {
  NSString *log = [NotificationLog read];
  resolve(log);
}

- (void)clearNotificationLog {
  [NotificationLog clear];
}

// Android-only: they reserve part of the tablet rail from Android's edge Back gesture (see
// NativeTricordarrModule.kt and docs/architecture/interface/layout.md). iOS has no system Back
// gesture on that edge, so these exist only because every spec method must be implemented on both
// platforms.
- (void)setGestureExclusionRect:(double)left
                            top:(double)top
                          right:(double)right
                         bottom:(double)bottom {
  NSLog(@"setGestureExclusionRect is a no-op on iOS; only Android has a system Back gesture");
}

- (void)clearGestureExclusionRect {
  NSLog(@"clearGestureExclusionRect is a no-op on iOS");
}

// SceneDelegate owns the splash. This target can't see it, so it listens for this.
- (void)hideSplash {
  dispatch_async(dispatch_get_main_queue(), ^{
    [NSNotificationCenter.defaultCenter postNotificationName:@"hideSplashRequested" object:nil];
  });
}

@end
