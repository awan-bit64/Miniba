import { Check, Hand, Images, Palette, ShoppingBag, Trash2, Type, X } from 'lucide-react';
import type { Language } from '../types';
import { trEnFr } from '../i18n/translations';

interface StudioHelpModalProps {
  open: boolean;
  lang: Language;
  onClose: () => void;
  onQuickStartText: () => void;
  onQuickStartLibrary: () => void;
}

export function StudioHelpModal({
  open,
  lang,
  onClose,
  onQuickStartText,
  onQuickStartLibrary,
}: StudioHelpModalProps) {
  if (!open) return null;

  const steps = [
    {
      icon: Palette,
      num: '1',
      title: trEnFr(
        lang,
        'Ürününüzü ve renginizi seçin',
        'Choose your garment & shade',
        'Choisissez votre vêtement et teinte'
      ),
      desc: trEnFr(
        lang,
        'Sağ panelden tişört, sweatshirt veya hoodie seçin; daire renklerden dilediğiniz kumaş tonunu ve Pres Baskı ya da Dikiş / Nakış tekniğini belirleyin.',
        'On the right panel, switch between T-Shirt, Sweatshirt, or Hoodie, tap any circular fabric color, and choose Pressing or Sewing.',
        'Sur le panneau de droite, choisissez T-Shirt, Sweat ou Hoodie, sélectionnez une couleur circulaire et choisissez Pressage ou Couture.'
      ),
    },
    {
      icon: Images,
      num: '2',
      title: trEnFr(
        lang,
        'Metin veya görsel ekleyin (Ön, Arka ve Kollar)',
        'Add text or pictures on Front, Back & Sleeves',
        'Ajoutez du texte ou des images (Devant, Dos, Manches)'
      ),
      desc: trEnFr(
        lang,
        'Sol sekmeden yazı ekleyin, atölyemizin hazır görsellerinden seçin veya kendi fotoğrafınızı yükleyin. Üstteki kapsül düğmelerden arka yüz ve kollara geçebilirsiniz.',
        'Use the left tabs to add text, pick artwork from our Atelier Library, or upload your own photo. Switch between Front, Back, Left Arm, and Right Arm from the top bar.',
        'Utilisez les onglets à gauche pour ajouter du texte, choisir un motif de la galerie ou importer une photo. Changez de zone en haut.'
      ),
    },
    {
      icon: Hand,
      num: '3',
      title: trEnFr(
        lang,
        'Kumaş üzerinde tıklayın, düzenleyin veya silin',
        'Tap directly on the garment to edit, move, or delete',
        'Cliquez sur le vêtement pour modifier ou supprimer'
      ),
      desc: trEnFr(
        lang,
        'Bir metne tıkladığınızda sol taraftaki metin düzenleyici otomatik açılır. Sürükleyip taşıyın, köşeden büyütün veya görselin sağ üstündeki kırmızı × düğmesiyle tek tıkla silin.',
        'Clicking any text on the garment automatically opens the Text Editor on the left. Drag to position, use the round corner handle to resize, or click the red × right on the item to delete it.',
        'Cliquer sur un texte ouvre automatiquement l’éditeur à gauche. Glissez pour déplacer, redimensionnez ou cliquez sur la croix rouge × pour supprimer.'
      ),
    },
    {
      icon: ShoppingBag,
      num: '4',
      title: trEnFr(
        lang,
        'Bedeninizi seçin ve sepete ekleyin',
        'Pick your size and add to your bag',
        'Choisissez votre taille et ajoutez au panier'
      ),
      desc: trEnFr(
        lang,
        'Canlı fiyat özeti anında güncellenir. Kendi yüklediğiniz görseller ve özel renkler sipariş sonrası atölye onayından geçerek sevgiyle hazırlanır.',
        'Your live total updates automatically. Uploaded pictures and custom shades are reviewed by our atelier team before crafting begins.',
        'Le prix se met à jour en direct. Vos images personnelles et teintes sur mesure sont validées par notre atelier avant fabrication.'
      ),
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={trEnFr(lang, 'Tasarım Stüdyosu Rehberi', 'Design Studio Guide', 'Guide du Studio')}
      className="fixed inset-0 z-50 bg-[#1E2712]/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-[#FAFBF6] border border-[#DCE3CA] rounded-[34px] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-6 sm:px-8 pt-6 pb-4 border-b border-[#E5EBD6] flex items-start justify-between gap-4 bg-white">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF3E2] text-[#435818] text-[11px] font-medium mb-2">
              <Check className="w-3.5 h-3.5" />
              {trEnFr(lang, '4 Kolay Adımda Tasarım', '4 Simple Steps', '4 Étapes Simples')}
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl text-[#222916]">
              {trEnFr(
                lang,
                'Kendi Parçanızı Nasıl Tasarlarsınız?',
                'How to Design Your Own Apparel',
                'Comment Créer Votre Vêtement ?'
              )}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={trEnFr(lang, 'Rehberi kapat', 'Close guide', 'Fermer le guide')}
            className="w-10 h-10 rounded-full bg-[#F2F5EA] text-[#4A5438] hover:bg-[#587223] hover:text-white transition-colors flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Steps Grid */}
        <div className="p-6 sm:p-8 overflow-y-auto atelier-scroll space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="p-4 shape-leaf bg-white border border-[#E2E8D4] space-y-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-full bg-[#587223] text-[#FAFBF6] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-semibold text-[#222916] leading-snug">
                      {step.num}. {step.title}
                    </span>
                  </div>
                  <p className="text-xs text-[#546040] leading-relaxed">{step.desc}</p>
                </div>
              );
            })}
          </div>

          {/* Quick On-Canvas Controls Legend */}
          <div className="p-4 rounded-[24px] bg-[#EEF3E2] border border-[#DCE3CA] flex flex-wrap items-center justify-between gap-3 text-xs text-[#2E3A1C]">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#B9322C] text-white inline-flex items-center justify-center">
                <Trash2 className="w-3.5 h-3.5" />
              </span>
              <span>
                {trEnFr(
                  lang,
                  'Görselin sağ üstündeki kırmızı düğmeyle anında silin',
                  'Click the red button on any image to delete it',
                  'Cliquez sur le bouton rouge pour supprimer'
                )}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#587223] text-white inline-flex items-center justify-center">
                <Type className="w-3.5 h-3.5" />
              </span>
              <span>
                {trEnFr(
                  lang,
                  'Metne tıklayınca yazı editörü otomatik açılır',
                  'Tap any text to open the editor automatically',
                  'Touchez un texte pour ouvrir l’éditeur'
                )}
              </span>
            </div>
          </div>
        </div>

        {/* Footer Quick-Start Capsules */}
        <div className="px-6 sm:px-8 py-4 bg-white border-t border-[#E5EBD6] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onQuickStartText();
              }}
              className="px-4 py-2.5 rounded-full bg-[#587223] text-[#FAFBF6] text-xs font-medium hover:bg-[#435818] transition-colors inline-flex items-center gap-1.5"
            >
              <Type className="w-3.5 h-3.5" />
              <span>{trEnFr(lang, 'Hemen Metin Ekle', 'Start with Text', 'Commencer par du texte')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onQuickStartLibrary();
              }}
              className="px-4 py-2.5 rounded-full border border-[#587223] text-[#263214] text-xs font-medium hover:bg-[#EEF3E2] transition-colors inline-flex items-center gap-1.5"
            >
              <Images className="w-3.5 h-3.5 text-[#587223]" />
              <span>{trEnFr(lang, 'Görsel Galerisini Aç', 'Browse Pictures', 'Voir les images')}</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full text-xs font-medium text-[#5E684B] hover:text-[#263214] hover:bg-[#F2F4EB] transition-colors"
          >
            {trEnFr(lang, 'Anladım, Başlayalım', 'Got it, let’s design', 'Compris, commençons')}
          </button>
        </div>
      </div>
    </div>
  );
}
