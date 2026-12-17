import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useMemo, useState} from 'react';
import PdfRendererView from 'react-native-pdf-renderer';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {AppImage} from '#src/Components/Images/AppImage';
import {DiningMenuActionsMenu} from '#src/Components/Menus/Main/DiningMenuActionsMenu';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {ListTitleView} from '#src/Components/Views/ListTitleView';
import {ErrorView} from '#src/Components/Views/Static/ErrorView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {BaseWarningView} from '#src/Components/Views/Warnings/BaseWarningView';
import {useAppImage} from '#src/Context/Contexts/AppImageContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useHalNetworkHeader} from '#src/Hooks/Server/useHalNetworkHeader';
import {getMenuFileKind, getMenuFileMimeType} from '#src/Libraries/Dining/HalMenus';
import {getDownloadFileExtension} from '#src/Libraries/Download';
import {createLogger} from '#src/Libraries/Logger';
import {saveFileToPickedDirectory} from '#src/Libraries/Storage/saveFileToPickedDirectory';
import {shareLocalFile} from '#src/Libraries/Storage/shareLocalFile';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useHalMenuImageDataQuery, useHalMenuPdfQuery, useHalMenusQuery} from '#src/Queries/Dining/DiningQueries';
import {DiningFeatureScreen} from '#src/Screens/Checkpoint/DiningFeatureScreen';

const logger = createLogger('DiningMenuScreen.tsx');

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.diningMenuScreen>;

const NO_MENU_MESSAGE = 'This menu is not available.';
const UNREADABLE_MESSAGE = 'This menu could not be displayed.';
const UNSUPPORTED_MESSAGE =
  'The app cannot show this menu\u2019s file format. Download the file to open it in another app.';

/**
 * One Holland America menu, shown in the app: a scrollable, zoomable PDF, or a picture in the image viewer for the few
 * menus that are one. The file is downloaded to the cache first because the viewer reads local files only; the menu
 * itself comes from the cached menu list. A menu of any other type can still be saved or shared. Behind the dining
 * feature checkpoint.
 */
export const DiningMenuScreen = (props: Props) => (
  <DiningFeatureScreen>
    <DiningMenuScreenInner {...props} />
  </DiningFeatureScreen>
);

const DiningMenuScreenInner = ({route}: Props) => {
  const {menuID} = route.params;
  const {commonStyles} = useStyles();
  const {data, isLoading: menusLoading, isError: menusError, base, refresh: refreshMenus} = useHalMenusQuery();
  const menu = useMemo(() => data?.results.find(candidate => candidate.id === menuID), [data, menuID]);
  const pdf = useHalMenuPdfQuery(menu, base);
  const [unreadable, setUnreadable] = useState(false);
  const [busy, setBusy] = useState(false);
  const {setSnackbarPayload} = useSnackbar();
  const pdfUri = pdf.data;
  const menuName = menu?.name;
  const mimeType = menu ? getMenuFileMimeType(menu) : undefined;
  const kind = menu ? getMenuFileKind(menu) : 'other';
  const {fromData} = useAppImage();
  const {data: imageBase64} = useHalMenuImageDataQuery(kind === 'image' ? pdfUri : undefined);
  const image = useMemo(
    () => (imageBase64 && mimeType ? fromData(imageBase64, mimeType) : undefined),
    [fromData, imageBase64, mimeType],
  );

  // Runs a save or share of the downloaded PDF, one at a time, and reports a failure in a snackbar.
  const runFileAction = useCallback(
    async (action: (uri: string, name: string, type: string) => Promise<string | undefined>) => {
      if (!pdfUri || !menuName || !mimeType) {
        return;
      }
      setBusy(true);
      try {
        const message = await action(pdfUri, menuName, mimeType);
        if (message) {
          setSnackbarPayload({message, messageType: 'success'});
        }
      } catch (error) {
        logger.error('Menu file action failed', error);
        setSnackbarPayload({message: 'Something went wrong with the menu file.', messageType: 'error'});
      } finally {
        setBusy(false);
      }
    },
    [menuName, mimeType, pdfUri, setSnackbarPayload],
  );

  const handleShare = useCallback(
    () =>
      runFileAction(async (uri, name, type) => {
        await shareLocalFile({uri, mimeType: type, fileName: `${name}.${getDownloadFileExtension(type)}`});
        return undefined;
      }),
    [runFileAction],
  );

  const handleSave = useCallback(
    () =>
      runFileAction(async (uri, name, type) => {
        const result = await saveFileToPickedDirectory({baseName: name, mimeType: type, sourceUri: uri});
        return result === 'saved' ? 'Menu saved.' : undefined;
      }),
    [runFileAction],
  );

  const headerActions = useMemo(
    () => (pdfUri ? <DiningMenuActionsMenu onSave={handleSave} onShare={handleShare} busy={busy} /> : undefined),
    [busy, handleSave, handleShare, pdfUri],
  );
  useHalNetworkHeader(headerActions);
  const {refetch: refetchPdf} = pdf;
  const {refreshing, onRefresh} = useRefresh({
    refresh: async () => {
      setUnreadable(false);
      await refreshMenus();
      await refetchPdf();
    },
  });

  if (menusLoading || (menu && pdf.isLoading)) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  if (menusError || pdf.isError) {
    return <ErrorView refreshing={refreshing} onRefresh={onRefresh} onRetry={onRefresh} />;
  }

  if (!menu || !pdf.data) {
    return <ErrorView refreshing={refreshing} onRefresh={onRefresh} message={NO_MENU_MESSAGE} />;
  }

  if (kind === 'other') {
    return (
      <AppView>
        <ScrollingContentView
          isStack={true}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
          <ListTitleView title={menu.name} />
          <BaseWarningView variant={'negative'} title={'Unsupported Format'} message={UNSUPPORTED_MESSAGE} />
          <PaddedContentView padTop={true}>
            <PrimaryActionButton
              testID={'diningMenuDownload-button'}
              buttonText={'Download'}
              icon={AppIcons.download}
              disabled={busy}
              onPress={handleSave}
            />
          </PaddedContentView>
        </ScrollingContentView>
      </AppView>
    );
  }

  if (unreadable) {
    return <ErrorView refreshing={refreshing} onRefresh={onRefresh} onRetry={onRefresh} message={UNREADABLE_MESSAGE} />;
  }

  if (kind === 'image') {
    return (
      <AppView>
        <ScrollingContentView
          isStack={true}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
          <ListTitleView title={menu.name} />
          {image ? <AppImage image={image} mode={'scaledimage'} /> : <LoadingView />}
        </ScrollingContentView>
      </AppView>
    );
  }

  return (
    <AppView contentWidth={'full'}>
      <ListTitleView title={menu.name} />
      <PdfRendererView
        style={commonStyles.flex}
        source={pdf.data}
        distanceBetweenPages={16}
        maxZoom={5}
        onError={() => setUnreadable(true)}
      />
    </AppView>
  );
};
