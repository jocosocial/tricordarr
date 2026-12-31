import {createContext, type RefObject, useContext} from 'react';
import type {ViewInstance} from 'react-native';

/**
 * The views that clip the images inside them, such as a list or an image gallery, outermost first.
 */
export const ImageViewportContext = createContext<RefObject<ViewInstance | null>[]>([]);
ImageViewportContext.displayName = 'ImageViewportContext';

export const useImageViewports = () => useContext(ImageViewportContext);
