import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  Check,
  Copy,
  Crop,
  Edit3,
  HelpCircle,
  Images,
  ImagePlus,
  Italic,
  Layers,
  LayoutTemplate,
  Redo2,
  RotateCcw,
  RotateCw,
  Search,
  Shirt,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  ArtworkItem,
  CraftMethod,
  Currency,
  CustomTShirtDesign,
  DesignElement,
  DesignTemplate,
  FontOption,
  GarmentType,
  Language,
  LibraryPictureItem,
  PricingConfig,
  TShirtColor,
  TShirtSide,
  TShirtSize,
} from '../types';
import {
  GARMENT_COLOR_HEX,
  getPrintZoneBounds,
  isDarkColorHex,
  resolveGarmentHex,
} from '../constants/assets';
import { calculateCustomTShirtPrice, evaluateDesignApproval } from '../utils/pricing';
import {
  createHistory,
  evaluateImagePrintQuality,
  pushHistory,
  redoHistory,
  reorderElementLayer,
  snapAndClampPosition,
  undoHistory,
} from '../utils/designerMath';
import {
  renderMockupPreviewDataUrl,
  renderProductionTransparentPng,
} from '../utils/canvasExport';
import {
  formatPrice,
  localizeCategory,
  localizeColorLabel,
  localizeGarmentType,
  localizeSideLabel,
  localizeTemplate,
  trEnFr,
} from '../i18n/translations';
import { GarmentVisual } from './GarmentVisual';
import { DesignerProductPanel } from './DesignerProductPanel';
import { StudioHelpModal } from './StudioHelpModal';

type LeftToolTab = 'text' | 'pictures' | 'upload' | 'templates';

interface DesignerCanvasState {
  frontElements: DesignElement[];
  backElements: DesignElement[];
  leftArmElements: DesignElement[];
  rightArmElements: DesignElement[];
}

interface TShirtDesignerProps {
  lang: Language;
  currency: Currency;
  pricing: PricingConfig;
  artworks: ArtworkItem[];
  libraryPictures: LibraryPictureItem[];
  templates: DesignTemplate[];
  fonts: FontOption[];
  initialDesign?: CustomTShirtDesign | null;
  editingCartItemId?: string | null;
  onAddToCart: (
    design: CustomTShirtDesign,
    unitPrice: number,
    editingCartItemId?: string | null
  ) => void;
  onCancelEdit?: () => void;
}

const DRAFT_STORAGE_KEY = 'miniba_designer_draft_v2';
const GUIDE_DISMISSED_KEY = 'miniba_studio_guide_dismissed_v1';

const TEXT_COLOR_SWATCHES = [
  '#222916',
  '#FAFBF6',
  '#587223',
  '#8A7248',
  '#2B6E8C',
  '#A92B2B',
  '#C9D29F',
  '#D4A373',
];

function createEmptyCanvas(): DesignerCanvasState {
  return {
    frontElements: [],
    backElements: [],
    leftArmElements: [],
    rightArmElements: [],
  };
}

function getElementsForSide(canvas: DesignerCanvasState, side: TShirtSide): DesignElement[] {
  if (side === 'back') return canvas.backElements;
  if (side === 'left-arm') return canvas.leftArmElements;
  if (side === 'right-arm') return canvas.rightArmElements;
  return canvas.frontElements;
}

function setElementsForSide(
  canvas: DesignerCanvasState,
  side: TShirtSide,
  elements: DesignElement[]
): DesignerCanvasState {
  if (side === 'back') return { ...canvas, backElements: elements };
  if (side === 'left-arm') return { ...canvas, leftArmElements: elements };
  if (side === 'right-arm') return { ...canvas, rightArmElements: elements };
  return { ...canvas, frontElements: elements };
}

export function TShirtDesigner({
  lang,
  currency,
  pricing,
  artworks,
  libraryPictures,
  templates,
  fonts,
  initialDesign,
  editingCartItemId,
  onAddToCart,
  onCancelEdit,
}: TShirtDesignerProps) {
  const enabledFonts = useMemo(() => fonts.filter((f) => f.enabled), [fonts]);
  const enabledArtworks = useMemo(() => artworks.filter((a) => a.enabled), [artworks]);
  const enabledLibraryPictures = useMemo(
    () => libraryPictures.filter((p) => p.enabled),
    [libraryPictures]
  );
  const enabledTemplates = useMemo(() => templates.filter((t) => t.enabled), [templates]);

  const bootstrapState = useMemo(() => {
    if (initialDesign) {
      return {
        designId: initialDesign.id,
        designName: initialDesign.name,
        garmentType: (initialDesign.garmentType || 'tshirt') as GarmentType,
        color: initialDesign.color,
        customColorHex: initialDesign.customColorHex || '#587223',
        craftMethod: (initialDesign.craftMethod || 'pressing') as CraftMethod,
        size: initialDesign.size,
        quantity: initialDesign.quantity,
        canvas: {
          frontElements: initialDesign.frontElements || [],
          backElements: initialDesign.backElements || [],
          leftArmElements: initialDesign.leftArmElements || [],
          rightArmElements: initialDesign.rightArmElements || [],
        },
      };
    }
    try {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          designId: parsed.designId || `des-${Date.now()}`,
          designName: parsed.designName || 'Kişiye Özel Tasarım',
          garmentType: (parsed.garmentType || 'tshirt') as GarmentType,
          color: (parsed.color || 'white') as TShirtColor,
          customColorHex: parsed.customColorHex || '#587223',
          craftMethod: (parsed.craftMethod || 'pressing') as CraftMethod,
          size: (parsed.size || 'M') as TShirtSize,
          quantity: Math.max(1, Number(parsed.quantity) || 1),
          canvas: {
            frontElements: parsed.canvas?.frontElements || [],
            backElements: parsed.canvas?.backElements || [],
            leftArmElements: parsed.canvas?.leftArmElements || [],
            rightArmElements: parsed.canvas?.rightArmElements || [],
          },
        };
      }
    } catch {
      // ignore invalid storage
    }
    const defaultName = trEnFr(
      lang,
      'Kişiye Özel Tasarım',
      'Custom Atelier Piece',
      'Création Sur Mesure'
    );
    return {
      designId: `des-${Date.now()}`,
      designName: defaultName,
      garmentType: 'tshirt' as GarmentType,
      color: 'white' as TShirtColor,
      customColorHex: '#587223',
      craftMethod: 'pressing' as CraftMethod,
      size: 'M' as TShirtSize,
      quantity: 1,
      canvas: createEmptyCanvas(),
    };
  }, [initialDesign, lang]);

  const [designId, setDesignId] = useState(bootstrapState.designId);
  const [designName, setDesignName] = useState(bootstrapState.designName);
  const [garmentType, setGarmentType] = useState<GarmentType>(bootstrapState.garmentType);
  const [color, setColor] = useState<TShirtColor>(bootstrapState.color);
  const [customColorHex, setCustomColorHex] = useState<string>(bootstrapState.customColorHex);
  const [craftMethod, setCraftMethod] = useState<CraftMethod>(bootstrapState.craftMethod);
  const [size, setSize] = useState<TShirtSize>(bootstrapState.size);
  const [quantity, setQuantity] = useState<number>(bootstrapState.quantity);
  const [side, setSide] = useState<TShirtSide>('front');
  const [history, setHistory] = useState(() =>
    createHistory<DesignerCanvasState>(bootstrapState.canvas)
  );
  const [selectedId, setSelectedId] = useState<string | null>(
    bootstrapState.canvas.frontElements[0]?.id || null
  );
  const [activeTab, setActiveTab] = useState<LeftToolTab>('text');
  const [picturesSubTab, setPicturesSubTab] = useState<'library' | 'icons'>('library');
  const [mobilePanel, setMobilePanel] = useState<LeftToolTab | 'product' | null>(null);
  const [showLayersPopover, setShowLayersPopover] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [showQuickGuideBar, setShowQuickGuideBar] = useState(() => {
    try {
      return localStorage.getItem(GUIDE_DISMISSED_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [zoom, setZoom] = useState(1);
  const [showPrintBounds, setShowPrintBounds] = useState(true);
  const [snapGuides, setSnapGuides] = useState<{ h: boolean; v: boolean }>({ h: false, v: false });

  const [artworkSearch, setArtworkSearch] = useState('');
  const [artworkCategory, setArtworkCategory] = useState('Tümü');
  const [librarySearch, setLibrarySearch] = useState('');
  const [libraryCategory, setLibraryCategory] = useState('Tümü');
  const [templateSearch, setTemplateSearch] = useState('');

  const [newTextValue, setNewTextValue] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [savingToCart, setSavingToCart] = useState(false);
  const [exportingPng, setExportingPng] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const printZoneRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const editTextInputRef = useRef<HTMLTextAreaElement | null>(null);
  const textColorInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!initialDesign) return;
    setDesignId(initialDesign.id);
    setDesignName(initialDesign.name);
    setGarmentType(initialDesign.garmentType || 'tshirt');
    setColor(initialDesign.color);
    setCustomColorHex(initialDesign.customColorHex || '#587223');
    setCraftMethod(initialDesign.craftMethod || 'pressing');
    setSize(initialDesign.size);
    setQuantity(initialDesign.quantity);
    setSide('front');
    setHistory(
      createHistory({
        frontElements: initialDesign.frontElements || [],
        backElements: initialDesign.backElements || [],
        leftArmElements: initialDesign.leftArmElements || [],
        rightArmElements: initialDesign.rightArmElements || [],
      })
    );
    const firstEl = initialDesign.frontElements[0];
    setSelectedId(firstEl?.id || null);
    if (firstEl?.type === 'text') setActiveTab('text');
  }, [initialDesign]);

  useEffect(() => {
    if (editingCartItemId) return;
    try {
      localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({
          designId,
          designName,
          garmentType,
          color,
          customColorHex,
          craftMethod,
          size,
          quantity,
          canvas: history.present,
        })
      );
    } catch {
      // ignore quota errors
    }
  }, [
    designId,
    designName,
    garmentType,
    color,
    customColorHex,
    craftMethod,
    size,
    quantity,
    history.present,
    editingCartItemId,
  ]);

  const currentElements = getElementsForSide(history.present, side);
  const selectedElement = useMemo(
    () => currentElements.find((el) => el.id === selectedId) || null,
    [currentElements, selectedId]
  );

  // Keyboard Delete / Backspace shortcut when an element is selected
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!selectedId) return;
      if (e.key !== 'Delete' && e.key !== 'Backspace') return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      const next = currentElements.filter((item) => item.id !== selectedId);
      const nextCanvas = setElementsForSide(history.present, side, next);
      setHistory((prev) => pushHistory(prev, nextCanvas));
      setSelectedId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedId, currentElements, history.present, side]);

  const darkGarment = isDarkColorHex(resolveGarmentHex(color, customColorHex));

  const priceBreakdown = useMemo(
    () =>
      calculateCustomTShirtPrice(pricing, {
        garmentType,
        color,
        craftMethod,
        size,
        quantity,
        hasFrontDesign: history.present.frontElements.length > 0,
        hasBackDesign: history.present.backElements.length > 0,
        hasLeftArmDesign: history.present.leftArmElements.length > 0,
        hasRightArmDesign: history.present.rightArmElements.length > 0,
      }),
    [pricing, garmentType, color, craftMethod, size, quantity, history.present]
  );

  const approvalCheck = useMemo(
    () =>
      evaluateDesignApproval({
        color,
        frontElements: history.present.frontElements,
        backElements: history.present.backElements,
        leftArmElements: history.present.leftArmElements,
        rightArmElements: history.present.rightArmElements,
      }),
    [color, history.present]
  );

  const artworkCategories = useMemo(
    () => ['Tümü', ...Array.from(new Set(enabledArtworks.map((a) => a.category)))],
    [enabledArtworks]
  );

  const libraryCategories = useMemo(
    () => ['Tümü', ...Array.from(new Set(enabledLibraryPictures.map((p) => p.category)))],
    [enabledLibraryPictures]
  );

  const filteredArtworks = useMemo(() => {
    const q = artworkSearch.trim().toLowerCase();
    return enabledArtworks.filter((a) => {
      const catOk = artworkCategory === 'Tümü' || a.category === artworkCategory;
      const qOk =
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.tags.some((tag) => tag.toLowerCase().includes(q));
      return catOk && qOk;
    });
  }, [enabledArtworks, artworkCategory, artworkSearch]);

  const filteredLibraryPictures = useMemo(() => {
    const q = librarySearch.trim().toLowerCase();
    return enabledLibraryPictures.filter((p) => {
      const catOk = libraryCategory === 'Tümü' || p.category === libraryCategory;
      const qOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.nameEn && p.nameEn.toLowerCase().includes(q)) ||
        (p.nameFr && p.nameFr.toLowerCase().includes(q)) ||
        p.tags.some((t) => t.toLowerCase().includes(q));
      return catOk && qOk;
    });
  }, [enabledLibraryPictures, libraryCategory, librarySearch]);

  const filteredTemplates = useMemo(() => {
    const q = templateSearch.trim().toLowerCase();
    return enabledTemplates.filter(
      (t) =>
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
    );
  }, [enabledTemplates, templateSearch]);

  function notify(msg: string) {
    setToastMessage(msg);
    setTimeout(() => setToastMessage((curr) => (curr === msg ? null : curr)), 2600);
  }

  function dismissQuickGuideBar() {
    setShowQuickGuideBar(false);
    try {
      localStorage.setItem(GUIDE_DISMISSED_KEY, '1');
    } catch {
      // ignore
    }
  }

  function focusTextEditorInput() {
    setTimeout(() => {
      const el = editTextInputRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    }, 40);
  }

  /**
   * Automatically opens the matching editor panel whenever the user selects an element on the garment:
   * - Clicking any Text element immediately opens the Text Editor (and focuses the input if requested).
   * - Clicking an uploaded photo opens Upload controls; clicking a library picture or line icon opens Pictures.
   */
  function selectElementOnCanvas(el: DesignElement, shouldFocusText = false) {
    setSelectedId(el.id);
    if (el.type === 'text') {
      setActiveTab('text');
      if (typeof window !== 'undefined' && window.innerWidth < 1024 && shouldFocusText) {
        setMobilePanel('text');
      }
      if (shouldFocusText) {
        focusTextEditorInput();
      }
    } else if (el.type === 'image') {
      if (el.imageSource === 'library') {
        setActiveTab('pictures');
        setPicturesSubTab('library');
      } else {
        setActiveTab('upload');
      }
    } else if (el.type === 'artwork') {
      setActiveTab('pictures');
      setPicturesSubTab('icons');
    }
  }

  function handleSmartGarmentColorChange(nextColor: TShirtColor, nextHex = customColorHex) {
    const wasDark = isDarkColorHex(resolveGarmentHex(color, customColorHex));
    const willBeDark = isDarkColorHex(resolveGarmentHex(nextColor, nextHex));
    setColor(nextColor);
    if (nextHex !== customColorHex) {
      setCustomColorHex(nextHex);
    }
    if (wasDark !== willBeDark) {
      const fromDefault = wasDark ? '#FAFBF6' : '#222916';
      const toDefault = willBeDark ? '#FAFBF6' : '#222916';
      const remapSide = (els: DesignElement[]) =>
        els.map((el) =>
          (el.type === 'text' || el.type === 'artwork') &&
          (el.color || '').toUpperCase() === fromDefault
            ? { ...el, color: toDefault }
            : el
        );
      setHistory((prev) => ({
        ...prev,
        present: {
          frontElements: remapSide(prev.present.frontElements),
          backElements: remapSide(prev.present.backElements),
          leftArmElements: remapSide(prev.present.leftArmElements),
          rightArmElements: remapSide(prev.present.rightArmElements),
        },
      }));
    }
  }

  function commitElements(nextSideElements: DesignElement[], recordHistory = true) {
    const nextCanvas = setElementsForSide(history.present, side, nextSideElements);
    setHistory((prev) =>
      recordHistory ? pushHistory(prev, nextCanvas) : { ...prev, present: nextCanvas }
    );
  }

  function updateSelected(patch: Partial<DesignElement>, recordHistory = true) {
    if (!selectedId) return;
    commitElements(
      currentElements.map((el) => (el.id === selectedId ? { ...el, ...patch } : el)),
      recordHistory
    );
  }

  function handleAddText(presetText?: string) {
    if (currentElements.length >= 20) {
      notify(
        trEnFr(
          lang,
          'Bir alanda en fazla 20 öğe ekleyebilirsiniz.',
          'Max 20 elements per side.',
          '20 éléments max par zone.'
        )
      );
      return;
    }
    const isSleeve = side === 'left-arm' || side === 'right-arm';
    const content = (presetText ?? newTextValue).trim() || (isSleeve ? 'EST. 2024' : 'Miniba Atelier');
    const nextZ = currentElements.reduce((m, e) => Math.max(m, e.zIndex), 0) + 1;
    const newEl: DesignElement = {
      id: `txt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      type: 'text',
      x: 50,
      y: 44 + ((currentElements.length % 4) * 8 - 8),
      width: isSleeve ? 80 : 74,
      height: isSleeve ? 18 : 16,
      rotation: 0,
      zIndex: nextZ,
      text: content,
      fontFamily: enabledFonts[0]?.family || '"Cormorant Garamond", serif',
      fontSize: isSleeve ? 68 : 78,
      fontWeight: 'bold',
      fontStyle: 'normal',
      textAlign: 'center',
      color: darkGarment ? '#FAFBF6' : '#222916',
      letterSpacing: 3,
      curveRadius: 0,
    };
    commitElements([...currentElements, newEl]);
    setSelectedId(newEl.id);
    setActiveTab('text');
    setNewTextValue('');
    focusTextEditorInput();
  }

  function handleAddLibraryPicture(pic: LibraryPictureItem) {
    if (currentElements.length >= 20) return;
    const nextZ = currentElements.reduce((m, e) => Math.max(m, e.zIndex), 0) + 1;
    const label =
      lang === 'fr' && pic.nameFr ? pic.nameFr : lang === 'en' && pic.nameEn ? pic.nameEn : pic.name;
    const newEl: DesignElement = {
      id: `libimg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      type: 'image',
      imageSource: 'library',
      libraryPictureId: pic.id,
      x: 50,
      y: 44,
      width: 56,
      height: 44,
      rotation: 0,
      zIndex: nextZ,
      imageUrl: pic.imageUrl,
      originalFileName: label,
      cropX: 0,
      cropY: 0,
      cropW: 1,
      cropH: 1,
    };
    commitElements([...currentElements, newEl]);
    setSelectedId(newEl.id);
    notify(
      trEnFr(
        lang,
        `"${label}" atölye galerisinden eklendi.`,
        `Added "${label}" from Atelier Library.`,
        `"${label}" ajouté depuis la galerie.`
      )
    );
  }

  function handleAddArtwork(art: ArtworkItem) {
    if (currentElements.length >= 20) return;
    const nextZ = currentElements.reduce((m, e) => Math.max(m, e.zIndex), 0) + 1;
    const newEl: DesignElement = {
      id: `art-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      type: 'artwork',
      x: 50,
      y: 44,
      width: 38,
      height: 30,
      rotation: 0,
      zIndex: nextZ,
      artworkId: art.id,
      svgPath: art.svgPath,
      svgViewBox: art.viewBox,
      color: darkGarment ? '#FAFBF6' : '#222916',
      strokeWidth: 2.8,
    };
    commitElements([...currentElements, newEl]);
    setSelectedId(newEl.id);
    notify(trEnFr(lang, `"${art.name}" eklendi.`, `Added "${art.name}".`, `"${art.name}" ajouté.`));
  }

  function handleApplyTemplate(tpl: DesignTemplate) {
    setColor(tpl.defaultColor);
    if (tpl.defaultGarment) setGarmentType(tpl.defaultGarment);
    setDesignName(tpl.name);
    const clonedFront = tpl.frontElements.map((el, i) => ({
      ...el,
      id: `tpl-${Date.now()}-f-${i}`,
    }));
    const clonedBack = tpl.backElements.map((el, i) => ({
      ...el,
      id: `tpl-${Date.now()}-b-${i}`,
    }));
    const clonedLeft = (tpl.leftArmElements || []).map((el, i) => ({
      ...el,
      id: `tpl-${Date.now()}-l-${i}`,
    }));
    const clonedRight = (tpl.rightArmElements || []).map((el, i) => ({
      ...el,
      id: `tpl-${Date.now()}-r-${i}`,
    }));
    setHistory((prev) =>
      pushHistory(prev, {
        frontElements: clonedFront,
        backElements: clonedBack,
        leftArmElements: clonedLeft,
        rightArmElements: clonedRight,
      })
    );
    setSide('front');
    setSelectedId(clonedFront[0]?.id || null);
    setMobilePanel(null);
    notify(
      trEnFr(lang, `"${tpl.name}" şablonu yüklendi.`, `Loaded "${tpl.name}".`, `Modèle "${tpl.name}" chargé.`)
    );
  }

  async function handleFileUpload(file: File | null) {
    if (!file) return;
    setUploadError(null);
    const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!allowed.includes(file.type.toLowerCase())) {
      setUploadError(
        trEnFr(
          lang,
          'Lütfen yalnızca PNG, JPG, JPEG veya WebP dosyası seçin.',
          'Please select a PNG, JPG, JPEG, or WebP file only.',
          'Veuillez sélectionner uniquement un fichier PNG, JPG, JPEG ou WebP.'
        )
      );
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError(
        trEnFr(lang, 'Görsel boyutu en fazla 10 MB olabilir.', 'Maximum file size is 10 MB.', 'Taille maximale : 10 Mo.')
      );
      return;
    }

    setUploading(true);
    try {
      const dataUrl: string = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const dims = await new Promise<{ w: number; h: number }>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
        img.onerror = reject;
        img.src = dataUrl;
      });

      let finalUrl = dataUrl;
      try {
        const res = await fetch('/api/uploads/artwork', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dataUrl }),
        });
        if (res.ok) {
          const uploaded = await res.json();
          if (uploaded.url) finalUrl = uploaded.url;
        }
      } catch {
        // Fallback to local dataUrl
      }

      const aspect = dims.w / Math.max(1, dims.h);
      const printAspect = pricing.printAreaCm.width / pricing.printAreaCm.height;
      let widthPct = 56;
      let heightPct = (widthPct * printAspect) / aspect;
      if (heightPct > 65) {
        heightPct = 65;
        widthPct = (heightPct * aspect) / printAspect;
      }

      const nextZ = currentElements.reduce((m, e) => Math.max(m, e.zIndex), 0) + 1;
      const newEl: DesignElement = {
        id: `img-${Date.now()}`,
        type: 'image',
        imageSource: 'upload',
        x: 50,
        y: 45,
        width: Math.round(Math.max(16, Math.min(88, widthPct))),
        height: Math.round(Math.max(14, Math.min(82, heightPct))),
        rotation: 0,
        zIndex: nextZ,
        imageUrl: finalUrl,
        originalFileName: file.name,
        naturalWidth: dims.w,
        naturalHeight: dims.h,
        cropX: 0,
        cropY: 0,
        cropW: 1,
        cropH: 1,
      };
      commitElements([...currentElements, newEl]);
      setSelectedId(newEl.id);
      notify(
        trEnFr(
          lang,
          'Görseliniz eklendi (Sipariş sonrası atölye onayına gönderilecektir).',
          'Uploaded image added (will be sent for atelier approval).',
          'Image ajoutée (soumise à validation par notre atelier).'
        )
      );
    } catch {
      setUploadError(
        trEnFr(lang, 'Görsel okunurken bir hata oluştu.', 'Failed to read image.', 'Erreur lors de la lecture.')
      );
    } finally {
      setUploading(false);
    }
  }

  function handleDuplicateSelected() {
    if (!selectedElement) return;
    const nextZ = currentElements.reduce((m, e) => Math.max(m, e.zIndex), 0) + 1;
    const copy: DesignElement = {
      ...selectedElement,
      id: `${selectedElement.type}-${Date.now()}`,
      x: Math.min(85, selectedElement.x + 5),
      y: Math.min(85, selectedElement.y + 5),
      zIndex: nextZ,
    };
    commitElements([...currentElements, copy]);
    setSelectedId(copy.id);
  }

  function handleDeleteElementById(id: string) {
    commitElements(currentElements.filter((e) => e.id !== id));
    if (selectedId === id) setSelectedId(null);
  }

  function handleDeleteSelected() {
    if (!selectedId) return;
    handleDeleteElementById(selectedId);
  }

  function handleReset() {
    setHistory((prev) => pushHistory(prev, createEmptyCanvas()));
    setSelectedId(null);
    notify(trEnFr(lang, 'Tasarım alanı sıfırlandı.', 'Canvas cleared.', 'Zone de création réinitialisée.'));
  }

  function startDrag(e: React.PointerEvent, el: DesignElement) {
    e.stopPropagation();
    selectElementOnCanvas(el, false);
    const zone = printZoneRef.current;
    if (!zone) return;
    const rect = zone.getBoundingClientRect();
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const origX = el.x;
    const origY = el.y;

    let moved = false;
    let latestElements = currentElements;
    const onMove = (moveEvt: PointerEvent) => {
      if (Math.hypot(moveEvt.clientX - startClientX, moveEvt.clientY - startClientY) > 3) {
        moved = true;
      }
      const dxPct = ((moveEvt.clientX - startClientX) / rect.width) * 100;
      const dyPct = ((moveEvt.clientY - startClientY) / rect.height) * 100;
      const snapped = snapAndClampPosition(origX + dxPct, origY + dyPct, el.width, el.height);
      setSnapGuides({ h: snapped.snappedHorizontalCenter, v: snapped.snappedVerticalCenter });
      latestElements = currentElements.map((item) =>
        item.id === el.id ? { ...item, x: snapped.x, y: snapped.y } : item
      );
      commitElements(latestElements, false);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setSnapGuides({ h: false, v: false });
      if (moved) {
        commitElements(latestElements, true);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  function startResize(e: React.PointerEvent, el: DesignElement) {
    e.stopPropagation();
    const zone = printZoneRef.current;
    if (!zone) return;
    const rect = zone.getBoundingClientRect();
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const origW = el.width;
    const origH = el.height;
    const origFontSize = el.fontSize ?? 68;

    let latestElements = currentElements;
    const onMove = (moveEvt: PointerEvent) => {
      const dxPct = ((moveEvt.clientX - startClientX) / rect.width) * 100 * 2;
      const dyPct = ((moveEvt.clientY - startClientY) / rect.height) * 100 * 2;
      const delta = (dxPct + dyPct) / 2;
      const scale = Math.max(0.25, (origW + delta) / Math.max(10, origW));
      const nextW = Math.max(12, Math.min(96, Math.round(origW * scale)));
      const nextH = Math.max(8, Math.min(92, Math.round(origH * scale)));
      const nextFont =
        el.type === 'text' ? Math.max(18, Math.min(180, Math.round(origFontSize * scale))) : el.fontSize;

      latestElements = currentElements.map((item) =>
        item.id === el.id
          ? { ...item, width: nextW, height: nextH, fontSize: nextFont }
          : item
      );
      commitElements(latestElements, false);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      commitElements(latestElements, true);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  function startRotate(e: React.PointerEvent, el: DesignElement) {
    e.stopPropagation();
    const zone = printZoneRef.current;
    if (!zone) return;
    const rect = zone.getBoundingClientRect();
    const centerX = rect.left + (el.x / 100) * rect.width;
    const centerY = rect.top + (el.y / 100) * rect.height;

    let latestElements = currentElements;
    const onMove = (moveEvt: PointerEvent) => {
      const angleRad = Math.atan2(moveEvt.clientY - centerY, moveEvt.clientX - centerX);
      let deg = Math.round((angleRad * 180) / Math.PI + 90);
      if (Math.abs(deg) <= 4) deg = 0;
      latestElements = currentElements.map((item) =>
        item.id === el.id ? { ...item, rotation: deg } : item
      );
      commitElements(latestElements, false);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      commitElements(latestElements, true);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  async function handleSaveToCart() {
    const totalEls =
      history.present.frontElements.length +
      history.present.backElements.length +
      history.present.leftArmElements.length +
      history.present.rightArmElements.length;

    if (totalEls === 0 && color !== 'custom') {
      notify(
        trEnFr(
          lang,
          'Sepete eklemeden önce en az bir metin, görsel veya çizim ekleyin.',
          'Please add at least one text, picture, or artwork before adding to bag.',
          'Veuillez ajouter au moins un texte, une image ou un motif avant d’ajouter au panier.'
        )
      );
      return;
    }

    setSavingToCart(true);
    try {
      const frontPreview = await renderMockupPreviewDataUrl({
        garmentType,
        color,
        customColorHex,
        side: 'front',
        elements: history.present.frontElements,
        widthPx: 480,
      });
      const backPreview =
        history.present.backElements.length > 0
          ? await renderMockupPreviewDataUrl({
              garmentType,
              color,
              customColorHex,
              side: 'back',
              elements: history.present.backElements,
              widthPx: 480,
            })
          : undefined;
      const leftArmPreview =
        history.present.leftArmElements.length > 0
          ? await renderMockupPreviewDataUrl({
              garmentType,
              color,
              customColorHex,
              side: 'left-arm',
              elements: history.present.leftArmElements,
              widthPx: 420,
            })
          : undefined;
      const rightArmPreview =
        history.present.rightArmElements.length > 0
          ? await renderMockupPreviewDataUrl({
              garmentType,
              color,
              customColorHex,
              side: 'right-arm',
              elements: history.present.rightArmElements,
              widthPx: 420,
            })
          : undefined;

      const designPayload: CustomTShirtDesign = {
        id: designId,
        name: designName.trim() || localizeGarmentType(garmentType, lang),
        garmentType,
        color,
        customColorHex: color === 'custom' ? customColorHex : undefined,
        craftMethod,
        size,
        quantity,
        frontElements: history.present.frontElements,
        backElements: history.present.backElements,
        leftArmElements: history.present.leftArmElements,
        rightArmElements: history.present.rightArmElements,
        frontPreviewDataUrl: frontPreview,
        backPreviewDataUrl: backPreview,
        leftArmPreviewDataUrl: leftArmPreview,
        rightArmPreviewDataUrl: rightArmPreview,
        requiresApproval: approvalCheck.requiresApproval,
        approvalReasons: approvalCheck.reasons,
        printAreaCm: pricing.printAreaCm,
        targetDpi: pricing.targetDpi,
        updatedAt: new Date().toISOString(),
      };

      onAddToCart(designPayload, priceBreakdown.finalUnitPrice, editingCartItemId);
      notify(
        editingCartItemId
          ? trEnFr(lang, 'Tasarım sepette güncellendi.', 'Design updated in bag.', 'Création mise à jour.')
          : trEnFr(lang, 'Özel tasarımınız sepete eklendi.', 'Custom design added to bag.', 'Création ajoutée au panier.')
      );
    } finally {
      setSavingToCart(false);
    }
  }

  async function handleDownloadProductionPng() {
    if (currentElements.length === 0) {
      notify(
        trEnFr(lang, 'İndirilecek tasarım öğesi bulunmuyor.', 'No design elements on this side.', 'Aucun élément sur cette zone.')
      );
      return;
    }
    setExportingPng(true);
    try {
      const result = await renderProductionTransparentPng({
        elements: currentElements,
        printAreaCm: pricing.printAreaCm,
        targetDpi: pricing.targetDpi,
      });
      const a = document.createElement('a');
      a.href = result.dataUrl;
      a.download = `miniba-${garmentType}-${designId}-${side}-${result.dpi}dpi.png`;
      a.click();
      notify(`PNG (${result.widthPx}×${result.heightPx} px · ${result.dpi} DPI)`);
    } finally {
      setExportingPng(false);
    }
  }

  const selectedImageDpi = useMemo(() => {
    if (!selectedElement || selectedElement.type !== 'image') return null;
    if (!selectedElement.naturalWidth || !selectedElement.naturalHeight) return null;
    return evaluateImagePrintQuality({
      naturalWidth: selectedElement.naturalWidth,
      naturalHeight: selectedElement.naturalHeight,
      elementWidthPct: selectedElement.width,
      elementHeightPct: selectedElement.height,
      printAreaCm: pricing.printAreaCm,
      cropW: selectedElement.cropW,
      cropH: selectedElement.cropH,
    });
  }, [selectedElement, pricing.printAreaCm]);

  const zone = getPrintZoneBounds(garmentType, side);

  // Clean 4-tab creative rail (fonts integrated into Text, icons integrated into Pictures, layers as subtle popover)
  const toolTabs: Array<{ id: LeftToolTab; label: string; icon: typeof Type }> = [
    { id: 'text', label: trEnFr(lang, 'Metin', 'Text', 'Texte'), icon: Type },
    { id: 'pictures', label: trEnFr(lang, 'Görsel', 'Pictures', 'Images'), icon: Images },
    { id: 'upload', label: trEnFr(lang, 'Yükle', 'Upload', 'Importer'), icon: ImagePlus },
    { id: 'templates', label: trEnFr(lang, 'Şablon', 'Templates', 'Modèles'), icon: LayoutTemplate },
  ];

  const sideTabs: Array<{ id: TShirtSide; count: number }> = [
    { id: 'front', count: history.present.frontElements.length },
    { id: 'back', count: history.present.backElements.length },
    { id: 'left-arm', count: history.present.leftArmElements.length },
    { id: 'right-arm', count: history.present.rightArmElements.length },
  ];

  function renderSelectedImageControls() {
    if (selectedElement?.type !== 'image') return null;
    return (
      <div className="p-3.5 rounded-[22px] bg-[#FAFBF6] border border-[#DCE3CA] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#263214] truncate">
            {selectedElement.originalFileName || trEnFr(lang, 'Seçili Görsel', 'Selected Image', 'Image')}
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleDuplicateSelected}
              aria-label={trEnFr(lang, 'Görseli çoğalt', 'Duplicate image', 'Dupliquer')}
              className="w-7 h-7 rounded-full border border-[#D4DCC1] bg-white hover:border-[#587223] flex items-center justify-center"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleDeleteSelected}
              aria-label={trEnFr(lang, 'Görseli sil', 'Delete image', 'Supprimer')}
              className="w-7 h-7 rounded-full border border-red-200 bg-red-50 text-[#B9322C] hover:bg-[#B9322C] hover:text-white flex items-center justify-center transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {selectedImageDpi && (
          <div
            className={`p-2.5 rounded-2xl border text-[11px] space-y-1 ${
              selectedImageDpi.quality === 'low'
                ? 'bg-amber-50 border-amber-300 text-amber-900'
                : 'bg-white border-[#DDE3CE] text-[#222916]'
            }`}
          >
            <div className="flex items-center gap-1.5 font-medium">
              {selectedImageDpi.quality === 'low' ? (
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-700" />
              ) : (
                <Check className="w-3.5 h-3.5 shrink-0 text-[#587223]" />
              )}
              <span className="tabular-nums">
                {selectedImageDpi.effectiveDpi} DPI ({selectedImageDpi.physicalWidthCm} × {selectedImageDpi.physicalHeightCm} cm)
              </span>
            </div>
            {selectedImageDpi.warningMessage && (
              <p className="text-[10px] leading-relaxed">{selectedImageDpi.warningMessage}</p>
            )}
          </div>
        )}

        <div className="space-y-2">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#263214]">
            <Crop className="w-3.5 h-3.5 text-[#587223]" />
            {trEnFr(lang, 'Kırpma & Döndürme', 'Crop & Rotate', 'Recadrer & Pivoter')}
          </span>
          <div>
            <div className="flex justify-between text-[11px] text-[#5E684B]">
              <span>{trEnFr(lang, 'Yatay Kırpma', 'Horizontal Crop', 'Recadrage H')}</span>
              <span className="font-mono">{Math.round((selectedElement.cropW ?? 1) * 100)}%</span>
            </div>
            <input
              type="range"
              min={30}
              max={100}
              value={Math.round((selectedElement.cropW ?? 1) * 100)}
              onChange={(e) => {
                const w = Number(e.target.value) / 100;
                updateSelected({ cropW: w, cropX: (1 - w) / 2 });
              }}
              className="w-full accent-[#587223]"
            />
          </div>
          <div>
            <div className="flex justify-between text-[11px] text-[#5E684B]">
              <span>{trEnFr(lang, 'Dikey Kırpma', 'Vertical Crop', 'Recadrage V')}</span>
              <span className="font-mono">{Math.round((selectedElement.cropH ?? 1) * 100)}%</span>
            </div>
            <input
              type="range"
              min={30}
              max={100}
              value={Math.round((selectedElement.cropH ?? 1) * 100)}
              onChange={(e) => {
                const h = Number(e.target.value) / 100;
                updateSelected({ cropH: h, cropY: (1 - h) / 2 });
              }}
              className="w-full accent-[#587223]"
            />
          </div>
          <div>
            <div className="flex justify-between text-[11px] text-[#5E684B]">
              <span>{trEnFr(lang, 'Döndürme', 'Rotation', 'Rotation')}</span>
              <span className="font-mono">{selectedElement.rotation}°</span>
            </div>
            <input
              type="range"
              min={-180}
              max={180}
              value={selectedElement.rotation}
              onChange={(e) => updateSelected({ rotation: Number(e.target.value) })}
              className="w-full accent-[#587223]"
            />
          </div>
        </div>
      </div>
    );
  }

  function renderToolPanelContent(tab: LeftToolTab) {
    if (tab === 'text') {
      return (
        <div className="space-y-4">
          {/* Quick Add New Text Capsule */}
          <div className="space-y-2">
            <label
              htmlFor="designer-new-text"
              className="block text-xs font-semibold text-[#263214] pl-1"
            >
              {trEnFr(
                lang,
                `Yeni Metin (${localizeSideLabel(side, lang)})`,
                `Add Text (${localizeSideLabel(side, lang)})`,
                `Ajouter du texte (${localizeSideLabel(side, lang)})`
              )}
            </label>
            <div className="flex gap-1.5">
              <input
                id="designer-new-text"
                type="text"
                value={newTextValue}
                onChange={(e) => setNewTextValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddText();
                  }
                }}
                placeholder={trEnFr(
                  lang,
                  'İsim, tarih veya kol yazısı...',
                  'Name, date, or sleeve text...',
                  'Prénom, date ou manche...'
                )}
                className="flex-1 min-w-0 px-3.5 py-2 rounded-full bg-[#FAFBF6] border border-[#D4DCC1] text-xs text-[#222916] focus:outline-none focus:border-[#587223] focus:bg-white"
              />
              <button
                type="button"
                data-testid="designer-add-text-btn"
                onClick={() => handleAddText()}
                className="px-4 py-2 rounded-full bg-[#587223] text-[#FAFBF6] text-xs font-medium hover:bg-[#435818] transition-colors whitespace-nowrap"
              >
                {trEnFr(lang, 'Ekle', 'Add', 'Ajouter')}
              </button>
            </div>
          </div>

          {/* Active Text Editor — auto-opened whenever text is clicked on canvas */}
          {selectedElement?.type === 'text' ? (
            <div
              data-testid="active-text-editor"
              className="space-y-4 p-4 rounded-[26px] bg-[#FAFBF6] border border-[#DCE3CA]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#263214]">
                  <span className="w-2 h-2 rounded-full bg-[#587223]" />
                  {trEnFr(lang, 'Metin Düzenleyici', 'Text Editor', 'Éditeur de texte')}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleDuplicateSelected}
                    aria-label={trEnFr(lang, 'Metni çoğalt', 'Duplicate text', 'Dupliquer')}
                    className="w-7 h-7 rounded-full border border-[#D4DCC1] bg-white hover:border-[#587223] flex items-center justify-center"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteSelected}
                    aria-label={trEnFr(lang, 'Metni sil', 'Delete text', 'Supprimer')}
                    className="w-7 h-7 rounded-full border border-red-200 bg-red-50 text-[#B9322C] hover:bg-[#B9322C] hover:text-white flex items-center justify-center transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="edit-selected-text" className="block text-[11px] text-[#5E684B] mb-1 pl-1">
                  {trEnFr(lang, 'Yazıyı Düzenle', 'Edit Your Words', 'Votre texte')}
                </label>
                <textarea
                  ref={editTextInputRef}
                  id="edit-selected-text"
                  data-testid="edit-selected-text-input"
                  rows={2}
                  value={selectedElement.text || ''}
                  onChange={(e) => updateSelected({ text: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-white border border-[#C7D2AF] text-xs font-medium text-[#222916] focus:outline-none focus:border-[#587223]"
                />
              </div>

              {/* Ink / Thread Circular Swatches */}
              <div>
                <span className="block text-[11px] text-[#5E684B] mb-2 pl-1">
                  {trEnFr(lang, 'Yazı / İplik Rengi', 'Ink / Thread Color', 'Couleur du texte / fil')}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {TEXT_COLOR_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Color ${hex}`}
                      onClick={() => updateSelected({ color: hex })}
                      className={`w-7 h-7 rounded-full border transition-transform hover:scale-110 ${
                        selectedElement.color === hex
                          ? 'ring-2 ring-[#587223] ring-offset-2 border-[#587223]'
                          : 'border-[#C6CFAF]'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <input
                    ref={textColorInputRef}
                    type="color"
                    aria-label={trEnFr(lang, 'Özel yazı rengi', 'Custom text color', 'Couleur personnalisée')}
                    value={selectedElement.color || '#222916'}
                    onChange={(e) => updateSelected({ color: e.target.value })}
                    className="sr-only"
                  />
                  <button
                    type="button"
                    onClick={() => textColorInputRef.current?.click()}
                    aria-label={trEnFr(lang, 'Özel renk seç', 'Pick custom ink color', 'Autre couleur')}
                    className="w-7 h-7 rounded-full border border-[#C6CFAF] hover:scale-110 transition-transform"
                    style={{
                      background:
                        'conic-gradient(from 0deg, #E87D72, #E6BE6C, #7AB56B, #4F94B8, #8E7CC3, #E87D72)',
                    }}
                  />
                </div>
              </div>

              {/* Style & Align Circular Buttons */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Bold"
                    onClick={() =>
                      updateSelected({
                        fontWeight: selectedElement.fontWeight === 'bold' ? 'normal' : 'bold',
                      })
                    }
                    className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors ${
                      selectedElement.fontWeight === 'bold'
                        ? 'bg-[#587223] text-white border-[#587223]'
                        : 'border-[#D4DCC1] bg-white hover:border-[#587223]'
                    }`}
                  >
                    <Bold className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Italic"
                    onClick={() =>
                      updateSelected({
                        fontStyle: selectedElement.fontStyle === 'italic' ? 'normal' : 'italic',
                      })
                    }
                    className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors ${
                      selectedElement.fontStyle === 'italic'
                        ? 'bg-[#587223] text-white border-[#587223]'
                        : 'border-[#D4DCC1] bg-white hover:border-[#587223]'
                    }`}
                  >
                    <Italic className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-1 p-1 rounded-full bg-white border border-[#DCE3CA]">
                  {(['left', 'center', 'right'] as const).map((align) => {
                    const Icon =
                      align === 'left' ? AlignLeft : align === 'center' ? AlignCenter : AlignRight;
                    return (
                      <button
                        key={align}
                        type="button"
                        aria-label={`Align ${align}`}
                        onClick={() => updateSelected({ textAlign: align })}
                        className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                          (selectedElement.textAlign || 'center') === align
                            ? 'bg-[#587223] text-white'
                            : 'text-[#4A5438] hover:bg-[#F2F4EB]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Visual Font Cards Directly Inside Text Editor */}
              <div>
                <span className="block text-[11px] text-[#5E684B] mb-1.5 pl-1">
                  {trEnFr(lang, 'Yazı Tipi', 'Font Style', 'Police')}
                </span>
                <div className="grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto atelier-scroll pr-0.5">
                  {enabledFonts.map((f) => {
                    const active = selectedElement.fontFamily === f.family;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => updateSelected({ fontFamily: f.family })}
                        className={`px-3 py-2 rounded-2xl border text-left transition-all ${
                          active
                            ? 'border-[#587223] bg-[#EEF3E2] text-[#222916]'
                            : 'border-[#E2E8D4] bg-white text-[#4A5438] hover:border-[#8AA159]'
                        }`}
                      >
                        <span className="block text-[10px] text-[#5E684B] truncate">{f.name}</span>
                        <span
                          className="block text-[13px] text-[#222916] truncate leading-tight mt-0.5"
                          style={{ fontFamily: f.family }}
                        >
                          {selectedElement.text || 'Miniba'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Clean Sliders */}
              <div className="space-y-2.5 pt-1">
                <div>
                  <div className="flex justify-between text-[11px] text-[#5E684B] mb-1">
                    <span>{trEnFr(lang, 'Yazı Boyutu', 'Font Size', 'Taille')}</span>
                    <span className="font-mono tabular-nums">{selectedElement.fontSize ?? 72}px</span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={170}
                    value={selectedElement.fontSize ?? 72}
                    onChange={(e) => updateSelected({ fontSize: Number(e.target.value) })}
                    className="w-full accent-[#587223]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-[#5E684B] mb-1">
                    <span>{trEnFr(lang, 'Harf Aralığı', 'Letter Spacing', 'Espacement')}</span>
                    <span className="font-mono tabular-nums">{selectedElement.letterSpacing ?? 0}</span>
                  </div>
                  <input
                    type="range"
                    min={-4}
                    max={24}
                    value={selectedElement.letterSpacing ?? 0}
                    onChange={(e) => updateSelected({ letterSpacing: Number(e.target.value) })}
                    className="w-full accent-[#587223]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-[#5E684B] mb-1">
                    <span>{trEnFr(lang, 'Kavisli Metin', 'Curved Text', 'Texte courbé')}</span>
                    <span className="font-mono tabular-nums">{selectedElement.curveRadius ?? 0}°</span>
                  </div>
                  <input
                    type="range"
                    min={-80}
                    max={80}
                    value={selectedElement.curveRadius ?? 0}
                    onChange={(e) => updateSelected({ curveRadius: Number(e.target.value) })}
                    className="w-full accent-[#587223]"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-[24px] bg-[#FAFBF6] border border-[#E3E9D5] space-y-3">
              <p className="text-xs text-[#4A5438] leading-relaxed">
                {trEnFr(
                  lang,
                  'Yukarıdan yazı ekleyin veya kumaş üzerindeki herhangi bir metne tıklayın — düzenleyici burada otomatik açılır.',
                  'Type a word above or tap any text directly on the garment — the text editor opens here automatically.',
                  'Ajoutez un texte ci-dessus ou cliquez sur un texte sur le vêtement — l’éditeur s’ouvre automatiquement.'
                )}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {['Miniba Atelier', 'EST. 2024', 'Pure Cotton'].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => handleAddText(sample)}
                    className="px-3 py-1.5 rounded-full bg-white border border-[#D4DCC1] text-[11px] font-medium text-[#263214] hover:border-[#587223] hover:bg-[#EEF3E2] transition-colors"
                  >
                    + {sample}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      );
    }

    if (tab === 'pictures') {
      return (
        <div className="space-y-3.5">
          {/* Sleek Capsule Switcher: Atelier Library | Line Icons */}
          <div className="p-1 rounded-full bg-[#EEF2E3] border border-[#DCE3CA] grid grid-cols-2 gap-1">
            <button
              type="button"
              data-testid="pictures-subtab-library"
              onClick={() => setPicturesSubTab('library')}
              className={`py-1.5 px-2 rounded-full text-[11px] font-semibold transition-all ${
                picturesSubTab === 'library'
                  ? 'bg-[#587223] text-[#FAFBF6] shadow-sm'
                  : 'text-[#394524] hover:bg-white/70'
              }`}
            >
              {trEnFr(lang, 'Atölye Galerisi', 'Atelier Library', 'Galerie Atelier')}
            </button>
            <button
              type="button"
              data-testid="pictures-subtab-icons"
              onClick={() => setPicturesSubTab('icons')}
              className={`py-1.5 px-2 rounded-full text-[11px] font-semibold transition-all ${
                picturesSubTab === 'icons'
                  ? 'bg-[#587223] text-[#FAFBF6] shadow-sm'
                  : 'text-[#394524] hover:bg-white/70'
              }`}
            >
              {trEnFr(lang, 'Çizgisel İkonlar', 'Line Icons', 'Icônes Fines')}
            </button>
          </div>

          {selectedElement?.type === 'image' && renderSelectedImageControls()}

          {picturesSubTab === 'library' ? (
            <div className="space-y-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#5E684B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={librarySearch}
                  onChange={(e) => setLibrarySearch(e.target.value)}
                  placeholder={trEnFr(lang, 'Görsel ara (zeytin, ayıcık...)', 'Search pictures...', 'Rechercher une image...')}
                  className="w-full pl-9 pr-3.5 py-2 rounded-full bg-[#FAFBF6] border border-[#D4DCC1] text-xs focus:outline-none focus:border-[#587223] focus:bg-white"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {libraryCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setLibraryCategory(cat)}
                    className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors ${
                      libraryCategory === cat
                        ? 'bg-[#587223] text-white'
                        : 'bg-[#EEF2E3] text-[#4A5438] hover:bg-[#DCE3CA]'
                    }`}
                  >
                    {localizeCategory(cat, lang)}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                {filteredLibraryPictures.map((pic) => {
                  const title =
                    lang === 'fr' && pic.nameFr
                      ? pic.nameFr
                      : lang === 'en' && pic.nameEn
                        ? pic.nameEn
                        : pic.name;
                  return (
                    <button
                      key={pic.id}
                      type="button"
                      data-testid={`library-pic-${pic.id}`}
                      onClick={() => handleAddLibraryPicture(pic)}
                      className="p-2.5 shape-leaf border border-[#DDE3CE] bg-white hover:border-[#587223] hover:shadow-sm transition-all flex flex-col items-center gap-2 text-center group"
                    >
                      <div className="w-full aspect-square rounded-2xl bg-[#FAFBF6] flex items-center justify-center p-2 overflow-hidden">
                        <img
                          src={pic.imageUrl}
                          alt={title}
                          className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                        />
                      </div>
                      <span className="text-[11px] font-medium text-[#263214] leading-tight line-clamp-2">
                        {title}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#5E684B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={artworkSearch}
                  onChange={(e) => setArtworkSearch(e.target.value)}
                  placeholder={trEnFr(lang, 'Çizim ara (kalp, pati...)', 'Search line icons...', 'Rechercher un motif...')}
                  className="w-full pl-9 pr-3.5 py-2 rounded-full bg-[#FAFBF6] border border-[#D4DCC1] text-xs focus:outline-none focus:border-[#587223] focus:bg-white"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {artworkCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setArtworkCategory(cat)}
                    className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors ${
                      artworkCategory === cat
                        ? 'bg-[#587223] text-white'
                        : 'bg-[#EEF2E3] text-[#4A5438] hover:bg-[#DCE3CA]'
                    }`}
                  >
                    {localizeCategory(cat, lang)}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1">
                {filteredArtworks.map((art) => (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => handleAddArtwork(art)}
                    className="p-2.5 rounded-2xl border border-[#DDE3CE] bg-white hover:border-[#587223] hover:bg-[#FAFBF6] transition-all flex flex-col items-center gap-1.5 text-center"
                  >
                    <svg viewBox={art.viewBox} className="w-8 h-8 text-[#263214]" aria-hidden="true">
                      <path
                        d={art.svgPath}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span className="text-[10px] text-[#4A5438] leading-tight line-clamp-1">
                      {art.name}
                    </span>
                  </button>
                ))}
              </div>

              {selectedElement?.type === 'artwork' && (
                <div className="p-3.5 rounded-[22px] bg-[#FAFBF6] border border-[#DDE3CE] space-y-2">
                  <span className="block text-[11px] font-semibold text-[#263214]">
                    {trEnFr(lang, 'Seçili İkon Rengi', 'Icon Color', 'Couleur du motif')}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {TEXT_COLOR_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => updateSelected({ color: hex })}
                        className={`w-7 h-7 rounded-full border transition-transform hover:scale-110 ${
                          selectedElement.color === hex
                            ? 'ring-2 ring-[#587223] ring-offset-1 border-[#587223]'
                            : 'border-[#C6CFAF]'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      );
    }

    if (tab === 'upload') {
      return (
        <div className="space-y-4">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFileUpload(e.dataTransfer.files?.[0] || null);
            }}
            className="rounded-[28px] border-2 border-dashed border-[#B2C092] bg-[#FAFBF6] p-6 text-center space-y-3"
          >
            <span className="w-12 h-12 rounded-full bg-[#EEF3E2] text-[#587223] mx-auto flex items-center justify-center">
              <ImagePlus className="w-6 h-6" strokeWidth={1.6} />
            </span>
            <div>
              <p className="text-xs font-semibold text-[#263214]">
                {trEnFr(lang, 'Kendi Galerinden Görsel Yükle', 'Upload Your Own Picture', 'Importer votre image')}
              </p>
              <p className="text-[11px] text-[#5E684B] mt-1">
                PNG, JPG, JPEG, WebP · Max 10 MB
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                handleFileUpload(e.target.files?.[0] || null);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="px-5 py-2.5 rounded-full bg-[#587223] text-[#FAFBF6] text-xs font-medium hover:bg-[#435818] disabled:opacity-50 transition-colors"
            >
              {uploading
                ? trEnFr(lang, 'Yükleniyor...', 'Uploading...', 'Importation...')
                : trEnFr(lang, 'Dosya Seç', 'Choose File', 'Choisir un fichier')}
            </button>
          </div>

          <div
            data-testid="upload-approval-cashback-note"
            className="p-4 rounded-[22px] bg-amber-50/95 border border-amber-300/80 text-amber-950 text-[11px] leading-relaxed space-y-1.5"
          >
            <p className="font-semibold flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              <span>
                {trEnFr(
                  lang,
                  'Atölye Onayı & Anında Cashback Garantisi',
                  'Atelier Approval & Instant Cashback Guarantee',
                  'Validation Atelier & Remboursement Instantané'
                )}
              </span>
            </p>
            <p>
              {trEnFr(
                lang,
                'Kendi cihazınızdan yüklediğiniz görseller özel tasarım olarak işaretlenir ve baskı/dikiş öncesi atölyemizin onayına gönderilir.',
                'Custom pictures uploaded from your device are flagged as Custom Designs and sent to our atelier for approval before crafting.',
                'Les images importées depuis votre appareil sont validées par notre atelier avant fabrication.'
              )}
            </p>
            <p className="font-semibold text-[#435818] bg-[#EEF3E2] px-3 py-1.5 rounded-xl border border-[#D4DFBC]">
              {trEnFr(
                lang,
                'Tasarımınız onaylanmazsa ödemeniz anında iade (anında cashback) edilir.',
                'If your design is not approved, your cashback will be instant.',
                'Si votre création n’est pas approuvée, le cashback / remboursement est instantané.'
              )}
            </p>
          </div>

          {uploadError && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-2xl p-3">
              {uploadError}
            </p>
          )}

          {renderSelectedImageControls()}
        </div>
      );
    }

    // Templates Tab
    return (
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#5E684B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={templateSearch}
            onChange={(e) => setTemplateSearch(e.target.value)}
            placeholder={trEnFr(lang, 'Hazır şablon ara...', 'Search ready templates...', 'Rechercher un modèle...')}
            className="w-full pl-9 pr-3.5 py-2 rounded-full bg-[#FAFBF6] border border-[#D4DCC1] text-xs focus:outline-none focus:border-[#587223] focus:bg-white"
          />
        </div>
        <div className="space-y-2.5">
          {filteredTemplates.map((tpl) => {
            const loc = localizeTemplate(tpl, lang);
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => handleApplyTemplate(tpl)}
                className="w-full text-left p-3.5 shape-leaf border border-[#DDE3CE] bg-white hover:border-[#587223] hover:bg-[#FAFBF6] transition-all space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#263214]">{loc.name}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#EEF3E2] text-[10px] font-medium text-[#435818]">
                    {loc.category}
                  </span>
                </div>
                <p className="text-[11px] text-[#5E684B] leading-snug">{loc.description}</p>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const productPanelElement = (
    <DesignerProductPanel
      lang={lang}
      currency={currency}
      pricing={pricing}
      designName={designName}
      onChangeDesignName={setDesignName}
      garmentType={garmentType}
      onChangeGarmentType={setGarmentType}
      color={color}
      customColorHex={customColorHex}
      onChangeColor={(nextColor) => handleSmartGarmentColorChange(nextColor, customColorHex)}
      onChangeCustomColorHex={(nextHex) => handleSmartGarmentColorChange('custom', nextHex)}
      craftMethod={craftMethod}
      onChangeCraftMethod={setCraftMethod}
      size={size}
      onChangeSize={setSize}
      quantity={quantity}
      onChangeQuantity={setQuantity}
      counts={{
        front: history.present.frontElements.length,
        back: history.present.backElements.length,
        leftArm: history.present.leftArmElements.length,
        rightArm: history.present.rightArmElements.length,
      }}
      priceBreakdown={priceBreakdown}
      approvalCheck={approvalCheck}
      savingToCart={savingToCart}
      exportingPng={exportingPng}
      canExportCurrentSide={currentElements.length > 0}
      editingCartItemId={editingCartItemId}
      onSaveToCart={handleSaveToCart}
      onCancelEdit={onCancelEdit}
      onDownloadPng={handleDownloadProductionPng}
    />
  );

  return (
    <div
      data-testid="tshirt-designer-workspace"
      data-garment={garmentType}
      data-color={color}
      data-craft={craftMethod}
      data-side={side}
      data-active-tab={activeTab}
      data-element-count={currentElements.length}
      className="min-h-[calc(100vh-4rem)] bg-atelier-linen flex flex-col"
    >
      {/* Clean Organic Studio Top Bar */}
      <div className="bg-white/90 backdrop-blur-md border-b border-[#E1E7D2] px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2 sm:gap-3 flex-wrap relative z-20">
        <div className="flex items-center gap-3 min-w-0 flex-wrap">
          <h1 className="font-editorial text-xl sm:text-2xl text-[#222916] whitespace-nowrap">
            {trEnFr(lang, 'Tasarım Stüdyosu', 'Design Studio', 'Studio Créatif')}
          </h1>

          {/* Sculpted Capsule 4-Side Switcher */}
          <div className="p-1 rounded-full bg-[#EEF2E3] border border-[#DCE3CA] flex items-center gap-0.5 shrink-0 overflow-x-auto">
            {sideTabs.map((st) => (
              <button
                key={st.id}
                type="button"
                data-testid={`side-tab-${st.id}`}
                onClick={() => {
                  setSide(st.id);
                  const nextEls = getElementsForSide(history.present, st.id);
                  setSelectedId(nextEls[0]?.id || null);
                }}
                className={`px-3 py-1 rounded-full text-[11px] sm:text-xs font-medium transition-all whitespace-nowrap ${
                  side === st.id
                    ? 'bg-[#587223] text-[#FAFBF6] shadow-sm'
                    : 'text-[#445032] hover:bg-white/70'
                }`}
              >
                {localizeSideLabel(st.id, lang)}
                {st.count > 0 ? ` (${st.count})` : ''}
              </button>
            ))}
          </div>
        </div>

        {/* Streamlined Circular Actions + Guide Pill */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            disabled={history.past.length === 0}
            onClick={() => setHistory((prev) => undoHistory(prev))}
            aria-label={trEnFr(lang, 'Geri al', 'Undo', 'Annuler')}
            className="w-9 h-9 rounded-full border border-[#DDE3CE] bg-white hover:border-[#587223] flex items-center justify-center disabled:opacity-35 transition-colors"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={history.future.length === 0}
            onClick={() => setHistory((prev) => redoHistory(prev))}
            aria-label={trEnFr(lang, 'İleri al', 'Redo', 'Rétablir')}
            className="w-9 h-9 rounded-full border border-[#DDE3CE] bg-white hover:border-[#587223] flex items-center justify-center disabled:opacity-35 transition-colors"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label={trEnFr(lang, 'Tuvali temizle', 'Clear canvas', 'Effacer')}
            className="w-9 h-9 rounded-full border border-[#DDE3CE] bg-white hover:border-[#587223] flex items-center justify-center transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Subtle Layers Popover Pill (only shown when elements exist) */}
          {currentElements.length > 0 && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowLayersPopover((v) => !v)}
                className={`px-3 py-1.5 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                  showLayersPopover
                    ? 'border-[#587223] bg-[#EEF3E2] text-[#222916]'
                    : 'border-[#DDE3CE] bg-white text-[#4A5438] hover:border-[#587223]'
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-[#587223]" />
                <span className="hidden sm:inline">
                  {trEnFr(lang, 'Katmanlar', 'Layers', 'Calques')}
                </span>
                <span className="font-mono text-[11px]">({currentElements.length})</span>
              </button>

              {showLayersPopover && (
                <div className="absolute right-0 mt-2 w-64 p-3 rounded-[24px] bg-white border border-[#DCE3CA] shadow-xl z-40 space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-semibold text-[#222916]">
                      {localizeSideLabel(side, lang)} ({currentElements.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowLayersPopover(false)}
                      aria-label="Close layers"
                      className="w-6 h-6 rounded-full hover:bg-[#F2F4EB] flex items-center justify-center"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="space-y-1.5 max-h-56 overflow-y-auto atelier-scroll">
                    {[...currentElements]
                      .sort((a, b) => b.zIndex - a.zIndex)
                      .map((el) => (
                        <div
                          key={el.id}
                          className={`px-2.5 py-2 rounded-2xl border flex items-center justify-between gap-1.5 ${
                            selectedId === el.id
                              ? 'border-[#587223] bg-[#F2F6E7]'
                              : 'border-[#E6ECD9] bg-[#FAFBF6]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => selectElementOnCanvas(el, el.type === 'text')}
                            className="text-left flex-1 truncate text-xs font-medium text-[#263214]"
                          >
                            {el.type === 'text'
                              ? el.text || 'Text'
                              : el.originalFileName || trEnFr(lang, 'Çizim', 'Icon', 'Motif')}
                          </button>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              aria-label="Move up"
                              onClick={() =>
                                commitElements(reorderElementLayer(currentElements, el.id, 'forward'))
                              }
                              className="w-6 h-6 rounded-full hover:bg-white flex items-center justify-center"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              aria-label="Move down"
                              onClick={() =>
                                commitElements(reorderElementLayer(currentElements, el.id, 'backward'))
                              }
                              className="w-6 h-6 rounded-full hover:bg-white flex items-center justify-center"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              aria-label="Delete layer"
                              onClick={() => handleDeleteElementById(el.id)}
                              className="w-6 h-6 rounded-full text-[#B9322C] hover:bg-red-50 flex items-center justify-center"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Compact Zoom Pill */}
          <div className="hidden md:flex items-center p-0.5 rounded-full bg-[#FAFBF6] border border-[#DDE3CE]">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.75, Math.round((z - 0.15) * 100) / 100))}
              aria-label="Zoom out"
              className="w-7 h-7 rounded-full hover:bg-white flex items-center justify-center"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-mono tabular-nums text-[#5E684B] px-1.5">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.5, Math.round((z + 0.15) * 100) / 100))}
              aria-label="Zoom in"
              className="w-7 h-7 rounded-full hover:bg-white flex items-center justify-center"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Interactive Beginner Walkthrough Guide Button */}
          <button
            type="button"
            data-testid="studio-help-btn"
            onClick={() => setHelpOpen(true)}
            className="px-3.5 py-2 rounded-full bg-[#263214] text-[#FAFBF6] text-xs font-medium hover:bg-[#587223] transition-colors inline-flex items-center gap-1.5 shadow-sm"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>{trEnFr(lang, 'Nasıl Çalışır?', 'How It Works', 'Guide')}</span>
          </button>
        </div>
      </div>

      {/* Toast Feedback Pill */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-full bg-[#263214] text-[#FAFBF6] px-5 py-2.5 text-xs font-medium shadow-lg"
        >
          {toastMessage}
        </div>
      )}

      {/* Main 3-Pane Organic Studio Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* LEFT CREATIVE SIDEBAR (Streamlined 4 Tabs) */}
        <aside className="hidden lg:flex lg:col-span-3 xl:col-span-3 bg-white border-r border-[#E1E7D2] min-h-[660px] max-h-[calc(100vh-8.25rem)]">
          <div className="w-[74px] border-r border-[#E9EEDF] bg-[#FAFBF6] flex flex-col items-center py-4 gap-2 shrink-0">
            {toolTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`studio-tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-14 py-2.5 rounded-2xl flex flex-col items-center gap-1 text-[10px] font-medium transition-all ${
                    active
                      ? 'bg-[#587223] text-[#FAFBF6] shadow-sm'
                      : 'text-[#4A5438] hover:bg-[#E8EED8] hover:text-[#222916]'
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={1.8} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
          <div className="flex-1 p-4 overflow-y-auto atelier-scroll">
            {renderToolPanelContent(activeTab)}
          </div>
        </aside>

        {/* CENTER INTERACTIVE GARMENT STAGE */}
        <main
          onClick={() => {
            setSelectedId(null);
            setShowLayersPopover(false);
          }}
          className="lg:col-span-6 xl:col-span-6 flex flex-col items-center justify-start p-4 sm:p-6 pb-24 lg:pb-8 overflow-auto gap-4"
        >
          {/* Friendly First-Time Beginner Starter Guide Strip */}
          {showQuickGuideBar && (
            <div
              data-testid="studio-starter-guide"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[540px] px-4 py-3 rounded-[26px] bg-white/95 border border-[#DCE3CA] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
            >
              <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-full bg-[#EEF3E2] text-[#587223] flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </span>
                <p className="text-[11px] sm:text-xs text-[#394524] leading-snug">
                  <strong className="text-[#222916]">
                    {trEnFr(lang, 'Yeni misiniz?', 'New here?', 'Première visite ?')}
                  </strong>{' '}
                  {trEnFr(
                    lang,
                    'Metin veya görsel ekleyin, kumaş üzerinde tıklayarak düzenleyin ya da kırmızı × ile silin.',
                    'Add text or a picture, tap any text on the shirt to edit it, or tap × right on an image to delete.',
                    'Ajoutez texte ou image, cliquez dessus pour éditer ou touchez × pour supprimer.'
                  )}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                {currentElements.length === 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleAddText()}
                      className="px-3 py-1.5 rounded-full bg-[#587223] text-[#FAFBF6] text-[11px] font-medium hover:bg-[#435818] transition-colors whitespace-nowrap"
                    >
                      + {trEnFr(lang, 'Metin', 'Text', 'Texte')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('pictures');
                        setPicturesSubTab('library');
                        if (window.innerWidth < 1024) setMobilePanel('pictures');
                      }}
                      className="px-3 py-1.5 rounded-full bg-[#EEF3E2] text-[#263214] text-[11px] font-medium hover:bg-[#DCE3CA] transition-colors whitespace-nowrap"
                    >
                      {trEnFr(lang, 'Görseller', 'Pictures', 'Images')}
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={dismissQuickGuideBar}
                  aria-label={trEnFr(lang, 'İpucunu kapat', 'Dismiss tip', 'Fermer l’astuce')}
                  className="w-7 h-7 rounded-full text-[#5E684B] hover:bg-[#F2F4EB] flex items-center justify-center"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Quick Mobile/Tablet & Narrow-Window Garment + Color Selector Strip */}
          <div
            data-testid="mobile-quick-garment-bar"
            onClick={(e) => e.stopPropagation()}
            className="lg:hidden w-full max-w-[540px] rounded-[24px] bg-white border border-[#DCE3CA] p-3 shadow-xs space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#F4F6EE] border border-[#E1E7D2]">
                {(['tshirt', 'sweatshirt', 'hoodie'] as GarmentType[]).map((gt) => (
                  <button
                    key={gt}
                    type="button"
                    onClick={() => setGarmentType(gt)}
                    aria-pressed={garmentType === gt}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-medium transition-all ${
                      garmentType === gt
                        ? 'bg-[#587223] text-[#FAFBF6] shadow-xs'
                        : 'text-[#4A5438] hover:text-[#263214]'
                    }`}
                  >
                    {localizeGarmentType(gt, lang)}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setMobilePanel((curr) => (curr === 'product' ? null : 'product'))}
                className="px-3 py-1.5 rounded-full bg-[#EEF3E2] text-[#263214] text-[11px] font-semibold hover:bg-[#DCE3CA]"
              >
                {trEnFr(lang, 'Tüm Seçenekler', 'All Options', 'Toutes Options')}
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                {(['white', 'black', 'sea-blue', 'red'] as const).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setColor(preset)}
                    aria-label={localizeColorLabel(preset, lang)}
                    aria-pressed={color === preset}
                    title={localizeColorLabel(preset, lang)}
                    className={`w-7 h-7 rounded-full border-2 transition-transform ${
                      color === preset
                        ? 'border-[#587223] scale-110 ring-2 ring-[#C9D29F]'
                        : 'border-[#D4DCC1]'
                    }`}
                    style={{ backgroundColor: GARMENT_COLOR_HEX[preset] }}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => setColor('custom')}
                  aria-label={localizeColorLabel('custom', lang, customColorHex)}
                  aria-pressed={color === 'custom'}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                    color === 'custom'
                      ? 'bg-[#587223] text-[#FAFBF6] border-[#587223]'
                      : 'bg-[#FAFBF6] text-[#4A5438] border-[#D4DCC1]'
                  }`}
                >
                  {trEnFr(lang, 'Özel', 'Custom', 'Perso')}
                </button>
              </div>
              <span className="text-[11px] font-medium text-[#5E684B]">
                {localizeColorLabel(color, lang, customColorHex)}
              </span>
            </div>
          </div>

          {/* Sculpted Organic Garment Mat */}
          <div
            className="relative w-full max-w-[430px] sm:max-w-[490px] aspect-[3/4] transition-transform duration-150 origin-center rounded-[36px] overflow-hidden shadow-[0_18px_48px_rgba(34,41,22,0.08)] border border-[#DCE3CA] bg-[#F2F4EB]"
            style={{ transform: `scale(${zoom})` }}
          >
            <GarmentVisual
              garmentType={garmentType}
              color={color}
              customColorHex={customColorHex}
              side={side}
              alt={`${localizeGarmentType(garmentType, lang)} ${localizeSideLabel(side, lang)}`}
              className="pointer-events-none"
            />

            {/* Printable Area Canvas Layer */}
            <div
              ref={printZoneRef}
              data-testid="designer-print-zone"
              className={`absolute rounded-2xl transition-colors ${
                showPrintBounds
                  ? darkGarment
                    ? 'border border-dashed border-[#FAFBF6]/50'
                    : 'border border-dashed border-[#587223]/55'
                  : ''
              }`}
              style={{
                left: `${zone.leftPct}%`,
                top: `${zone.topPct}%`,
                width: `${zone.widthPct}%`,
                height: `${zone.heightPct}%`,
              }}
            >
              {showPrintBounds && (
                <span
                  className={`absolute -top-6 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-[10px] font-mono tabular-nums pointer-events-none whitespace-nowrap ${
                    darkGarment
                      ? 'bg-[#222916]/65 text-[#FAFBF6]'
                      : 'bg-white/85 text-[#435818] border border-[#DCE3CA]'
                  }`}
                >
                  {localizeSideLabel(side, lang)} ·{' '}
                  {side === 'left-arm' || side === 'right-arm'
                    ? '10×26 cm'
                    : `${pricing.printAreaCm.width}×${pricing.printAreaCm.height} cm`}
                </span>
              )}

              {snapGuides.v && (
                <div
                  aria-hidden="true"
                  className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-px bg-[#587223] pointer-events-none z-30"
                />
              )}
              {snapGuides.h && (
                <div
                  aria-hidden="true"
                  className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-px bg-[#587223] pointer-events-none z-30"
                />
              )}

              {currentElements.length === 0 && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center pointer-events-none">
                  <p
                    className={`text-xs font-medium px-3 py-1.5 rounded-full ${
                      darkGarment
                        ? 'bg-[#222916]/45 text-[#FAFBF6]/85'
                        : 'bg-white/75 text-[#4A5438]'
                    }`}
                  >
                    {side === 'left-arm' || side === 'right-arm'
                      ? trEnFr(
                          lang,
                          'Kol üzerine metin veya görsel ekleyin',
                          'Add text or art onto this sleeve',
                          'Ajoutez texte ou motif sur cette manche'
                        )
                      : trEnFr(
                          lang,
                          'Soldan metin, görsel veya şablon ekleyin',
                          'Pick text, pictures, or a template on the left',
                          'Ajoutez texte, image ou modèle à gauche'
                        )}
                  </p>
                </div>
              )}

              {[...currentElements]
                .sort((a, b) => a.zIndex - b.zIndex)
                .map((el) => {
                  const isSelected = el.id === selectedId;
                  return (
                    <div
                      key={el.id}
                      data-testid={`canvas-element-${el.type}`}
                      onPointerDown={(e) => startDrag(e, el)}
                      onClick={(e) => {
                        e.stopPropagation();
                        selectElementOnCanvas(el, el.type === 'text');
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        selectElementOnCanvas(el, true);
                      }}
                      className={`absolute touch-none cursor-move select-none rounded-xl ${
                        isSelected
                          ? 'ring-2 ring-[#587223] ring-offset-1 z-20'
                          : 'hover:ring-1 hover:ring-[#587223]/60'
                      }`}
                      style={{
                        left: `${el.x}%`,
                        top: `${el.y}%`,
                        width: `${el.width}%`,
                        height: `${el.height}%`,
                        transform: `translate(-50%, -50%) rotate(${el.rotation}deg)`,
                        zIndex: isSelected ? 40 : el.zIndex,
                      }}
                    >
                      <div
                        className="w-full h-full flex items-center justify-center overflow-visible"
                        style={{
                          mixBlendMode:
                            !darkGarment && el.type !== 'image' ? 'multiply' : 'normal',
                        }}
                      >
                        {el.type === 'text' && (
                          <svg
                            viewBox="0 0 1000 260"
                            className="w-full h-full overflow-visible pointer-events-none"
                          >
                            {Math.abs(el.curveRadius ?? 0) >= 2 &&
                            !(el.text || '').includes('\n') ? (
                              (() => {
                                const pathId = `curve-live-${el.id}`;
                                const curve = el.curveRadius ?? 0;
                                const r = Math.max(150, (120 - Math.min(100, Math.abs(curve))) * 8);
                                const sweep = curve > 0 ? 1 : 0;
                                const d =
                                  curve > 0
                                    ? `M ${500 - r},${130 + r * 0.25} A ${r},${r} 0 0 ${sweep} ${500 + r},${130 + r * 0.25}`
                                    : `M ${500 - r},${130 - r * 0.25} A ${r},${r} 0 0 ${sweep} ${500 + r},${130 - r * 0.25}`;
                                return (
                                  <>
                                    <defs>
                                      <path id={pathId} d={d} fill="none" />
                                    </defs>
                                    <text
                                      fill={el.color || '#222916'}
                                      fontFamily={el.fontFamily || '"Plus Jakarta Sans", sans-serif'}
                                      fontSize={(el.fontSize ?? 72) * 1.35}
                                      fontWeight={el.fontWeight === 'bold' ? 700 : 400}
                                      fontStyle={el.fontStyle || 'normal'}
                                      letterSpacing={el.letterSpacing ?? 0}
                                      textAnchor="middle"
                                    >
                                      <textPath href={`#${pathId}`} startOffset="50%">
                                        {el.text}
                                      </textPath>
                                    </text>
                                  </>
                                );
                              })()
                            ) : (
                              (el.text || '').split('\n').map((line, i, arr) => {
                                const fs = (el.fontSize ?? 72) * 1.35;
                                const lh = fs * 1.15;
                                const yOffset = 130 + (i - (arr.length - 1) / 2) * lh;
                                return (
                                  <text
                                    key={i}
                                    x={
                                      el.textAlign === 'left'
                                        ? 40
                                        : el.textAlign === 'right'
                                          ? 960
                                          : 500
                                    }
                                    y={yOffset}
                                    fill={el.color || '#222916'}
                                    fontFamily={el.fontFamily || '"Plus Jakarta Sans", sans-serif'}
                                    fontSize={fs}
                                    fontWeight={el.fontWeight === 'bold' ? 700 : 400}
                                    fontStyle={el.fontStyle || 'normal'}
                                    letterSpacing={el.letterSpacing ?? 0}
                                    textAnchor={
                                      el.textAlign === 'left'
                                        ? 'start'
                                        : el.textAlign === 'right'
                                          ? 'end'
                                          : 'middle'
                                    }
                                    dominantBaseline="central"
                                  >
                                    {line}
                                  </text>
                                );
                              })
                            )}
                          </svg>
                        )}

                        {el.type === 'artwork' && el.svgPath && (
                          <svg
                            viewBox={el.svgViewBox || '0 0 100 100'}
                            className="w-full h-full pointer-events-none"
                          >
                            <path
                              d={el.svgPath}
                              fill="none"
                              stroke={el.color || '#222916'}
                              strokeWidth={el.strokeWidth ?? 2.8}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}

                        {el.type === 'image' && el.imageUrl && (
                          <div className="w-full h-full overflow-hidden pointer-events-none">
                            <img
                              src={el.imageUrl}
                              alt={el.originalFileName || 'Design image'}
                              className="w-full h-full object-contain"
                              style={{
                                transform: `scale(${1 / Math.max(0.3, el.cropW ?? 1)}, ${
                                  1 / Math.max(0.3, el.cropH ?? 1)
                                })`,
                              }}
                            />
                          </div>
                        )}
                      </div>

                      {/* Tactile Circular On-Image / On-Element Controls */}
                      {isSelected && (
                        <>
                          {/* Top-Center: Circular Rotate Handle */}
                          <button
                            type="button"
                            onPointerDown={(e) => startRotate(e, el)}
                            aria-label={trEnFr(lang, 'Döndür', 'Rotate item', 'Pivoter')}
                            title={trEnFr(lang, 'Döndür', 'Rotate', 'Pivoter')}
                            className="absolute -top-7 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-[#587223] text-white flex items-center justify-center shadow-md cursor-grab hover:scale-110 transition-transform"
                          >
                            <RotateCw className="w-3 h-3" />
                          </button>

                          {/* Top-Right: Direct Circular Delete Button Right on the Image/Element */}
                          <button
                            type="button"
                            data-testid="canvas-delete-selected"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteElementById(el.id);
                            }}
                            aria-label={trEnFr(lang, 'Öğeyi sil', 'Delete item', 'Supprimer')}
                            title={trEnFr(lang, 'Sil', 'Delete', 'Supprimer')}
                            className="absolute -top-3.5 -right-3.5 w-7 h-7 rounded-full bg-[#B9322C] text-white flex items-center justify-center shadow-md hover:bg-[#991B1B] hover:scale-110 transition-transform"
                          >
                            <X className="w-3.5 h-3.5" strokeWidth={2.5} />
                          </button>

                          {/* Top-Left: Edit Text (for text) or Duplicate (for image/artwork) */}
                          {el.type === 'text' ? (
                            <button
                              type="button"
                              data-testid="canvas-edit-text"
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                selectElementOnCanvas(el, true);
                              }}
                              aria-label={trEnFr(lang, 'Metni düzenle', 'Edit text', 'Modifier le texte')}
                              title={trEnFr(lang, 'Metni düzenle', 'Edit text', 'Modifier')}
                              className="absolute -top-3.5 -left-3.5 w-7 h-7 rounded-full bg-[#263214] text-white flex items-center justify-center shadow-md hover:bg-[#587223] hover:scale-110 transition-transform"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDuplicateSelected();
                              }}
                              aria-label={trEnFr(lang, 'Çoğalt', 'Duplicate item', 'Dupliquer')}
                              title={trEnFr(lang, 'Çoğalt', 'Duplicate', 'Dupliquer')}
                              className="absolute -top-3.5 -left-3.5 w-7 h-7 rounded-full bg-white border border-[#587223] text-[#263214] flex items-center justify-center shadow-md hover:bg-[#EEF3E2] hover:scale-110 transition-transform"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                          )}

                          {/* Bottom-Right: Circular Resize Handle (Zero Squares!) */}
                          <button
                            type="button"
                            onPointerDown={(e) => startResize(e, el)}
                            aria-label={trEnFr(lang, 'Boyutlandır', 'Resize item', 'Redimensionner')}
                            title={trEnFr(lang, 'Boyutlandır', 'Resize', 'Redimensionner')}
                            className="absolute -bottom-2.5 -right-2.5 w-5 h-5 rounded-full bg-white border-2 border-[#587223] cursor-nwse-resize shadow-md hover:scale-110 transition-transform"
                          />
                        </>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Subtle Bottom Studio Toggle Pill */}
          <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-[#5E684B]">
            <button
              type="button"
              onClick={() => setShowPrintBounds((v) => !v)}
              className={`px-3 py-1 rounded-full border text-[11px] font-medium transition-colors ${
                showPrintBounds
                  ? 'border-[#587223] bg-white text-[#263214]'
                  : 'border-[#DCE3CA] bg-white/60 text-[#5E684B]'
              }`}
            >
              {showPrintBounds
                ? trEnFr(lang, 'Baskı Çerçevesi: Açık', 'Print Guide: On', 'Cadre : Visible')
                : trEnFr(lang, 'Baskı Çerçevesi: Kapalı', 'Print Guide: Off', 'Cadre : Masqué')}
            </button>
            <span className="hidden sm:inline">
              {trEnFr(
                lang,
                'Sürükle · Metne tıkla düzenle · Kırmızı × ile anında sil',
                'Drag to position · Click text to edit · Click red × to delete',
                'Glissez · Cliquez pour éditer · Touchez × pour supprimer'
              )}
            </span>
          </div>
          {/* INLINE FULL RIGHT PANEL FOR MOBILE, TABLET & MINIMIZED SCREENS */}
          <section
            data-testid="mobile-inline-product-panel"
            aria-label={trEnFr(lang, 'Ürün, Renk ve Sipariş Seçenekleri', 'Garment, Color & Order Options', 'Options Vêtement & Commande')}
            onClick={(e) => e.stopPropagation()}
            className="lg:hidden w-full max-w-[540px] rounded-[28px] bg-white border border-[#DCE3CA] p-5 shadow-xs mt-2"
          >
            {productPanelElement}
          </section>
        </main>

        {/* RIGHT GARMENT & PRICING SIDEBAR (Desktop) */}
        <aside className="hidden lg:block lg:col-span-3 xl:col-span-3 bg-white border-l border-[#E1E7D2] p-5 overflow-y-auto max-h-[calc(100vh-8.25rem)] atelier-scroll">
          {productPanelElement}
        </aside>
      </div>

      {/* Interactive Beginner Walkthrough Modal */}
      <StudioHelpModal
        open={helpOpen}
        lang={lang}
        onClose={() => setHelpOpen(false)}
        onQuickStartText={() => {
          setActiveTab('text');
          handleAddText();
        }}
        onQuickStartLibrary={() => {
          setActiveTab('pictures');
          setPicturesSubTab('library');
        }}
      />

      {/* MOBILE BOTTOM COLLAPSIBLE DRAWER */}
      {mobilePanel && (
        <div className="lg:hidden fixed inset-x-0 bottom-16 z-40 bg-white border-t border-[#D4DCC1] rounded-t-[28px] shadow-2xl max-h-[68vh] flex flex-col overflow-hidden">
          <div className="px-5 py-3 border-b border-[#E7ECDC] flex items-center justify-between">
            <span className="text-xs font-semibold text-[#263214]">
              {mobilePanel === 'product'
                ? trEnFr(lang, 'Ürün, Renk, Teknik & Fiyat', 'Garment, Color, Craft & Price', 'Vêtement, Couleur & Prix')
                : toolTabs.find((t) => t.id === mobilePanel)?.label}
            </span>
            <button
              type="button"
              onClick={() => setMobilePanel(null)}
              aria-label="Close panel"
              className="w-8 h-8 rounded-full bg-[#F2F4EB] text-[#5E684B] flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-4 overflow-y-auto atelier-scroll">
            {mobilePanel === 'product'
              ? productPanelElement
              : renderToolPanelContent(mobilePanel)}
          </div>
        </div>
      )}

      {/* MOBILE BOTTOM STUDIO NAVIGATION BAR */}
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-[#DDE3CE] flex items-center justify-around px-2">
        {toolTabs.map((tab) => {
          const Icon = tab.icon;
          const active = mobilePanel === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMobilePanel((curr) => (curr === tab.id ? null : tab.id))}
              className={`flex flex-col items-center justify-center px-2 py-1.5 rounded-2xl text-[10px] font-medium transition-colors ${
                active ? 'bg-[#EEF3E2] text-[#435818] font-semibold' : 'text-[#5E684B]'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobilePanel((curr) => (curr === 'product' ? null : 'product'))}
          aria-pressed={mobilePanel === 'product'}
          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-[#587223] text-[#FAFBF6] text-[11px] font-medium whitespace-nowrap tabular-nums shadow-sm"
        >
          <Shirt className="w-3.5 h-3.5 shrink-0" />
          <span>
            {trEnFr(lang, 'Ürün', 'Garment', 'Modèle')} ·{' '}
            {formatPrice(priceBreakdown.lineTotal, currency, lang, pricing.exchangeRates)}
          </span>
        </button>
      </div>
    </div>
  );
}
