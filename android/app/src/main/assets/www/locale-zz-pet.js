// PhoneBox interface translations for the Desktop pet widget. See docs/DEVELOPMENT.md for the locale checks.
// Merged deeply into the other packs (check-release.py parses the JSON literal below).
function pbPetMerge(prev, extra) {
  const next = { ...prev };
  for (const [lang, pack] of Object.entries(extra)) {
    const old = next[lang] || {};
    next[lang] = {
      ...old,
      ...(pack.strings && { strings: { ...old.strings, ...pack.strings } }),
      ...(pack.catalog && { catalog: { ...old.catalog, ...pack.catalog } }),
      ...(pack.panel && { panel: { ...old.panel, ...pack.panel } }),
    };
  }
  return next;
}
window.PhoneBoxLocaleData = Object.assign(pbPetMerge(window.PhoneBoxLocaleData || {}, {
  "en": {
    "strings": {
      "s.pet.title": "Desktop pet",
      "s.pet.hint": "Configure the built-in Gemini娘 companion, import custom .codex-pet.zip spritesheets, and optionally enable AI chat (off by default).",
      "s.pet.defaultPet": "Default pet",
      "s.pet.upload": "Import .codex-pet.zip…",
      "s.pet.uploaded": "Imported pet: {name}",
      "s.pet.removed": "Custom pet removed",
      "s.pet.llmEnable": "Enable optional AI chat for the Desktop pet widget",
      "s.pet.apiUrl": "Chat API URL (OpenAI-compatible)",
      "s.pet.apiKey": "API key",
      "s.pet.removeKey": "Remove the saved key",
      "s.pet.model": "Model",
      "s.pet.systemPrompt": "Custom persona prompt (optional)",
      "s.pet.systemPromptPlaceholder": "Leave blank to use Gemini娘's built-in persona",
      "w.pet.askPlaceholder": "Say something to your pet…",
      "w.pet.thinking": "Thinking…"
    }
  },
  "tr": {
    "strings": {
      "s.pet.title": "Masaüstü evcil hayvanı",
      "s.pet.hint": "Yerleşik Gemini娘 arkadaşını yapılandırın, özel .codex-pet.zip sprite paketlerini içe aktarın ve isteğe bağlı yapay zekâ sohbetini açın (varsayılan olarak kapalı).",
      "s.pet.defaultPet": "Varsayılan evcil hayvan",
      "s.pet.upload": ".codex-pet.zip içe aktar…",
      "s.pet.uploaded": "İçe aktarıldı: {name}",
      "s.pet.removed": "Özel evcil hayvan kaldırıldı",
      "s.pet.llmEnable": "Masaüstü evcil hayvanı için isteğe bağlı yapay zekâ sohbetini aç",
      "s.pet.apiUrl": "Sohbet API adresi (OpenAI uyumlu)",
      "s.pet.apiKey": "API anahtarı",
      "s.pet.removeKey": "Kayıtlı anahtarı kaldır",
      "s.pet.model": "Model adı",
      "s.pet.systemPrompt": "Özel kişilik istemi (isteğe bağlı)",
      "s.pet.systemPromptPlaceholder": "Yerleşik Gemini娘 kişiliği için boş bırakın",
      "w.pet.askPlaceholder": "Evcil hayvanına bir şey söyle…",
      "w.pet.thinking": "Düşünüyor…"
    },
    "catalog": {
      "Desktop pet": "Masaüstü evcil hayvanı",
      "Interactive animated companion with Codex Pet spritesheets, system & AI reactions, and chat.": "Codex Pet sprite paketleri, sistem ve yapay zekâ tepkileri ile sohbet sunan etkileşimli animasyonlu arkadaş.",
      "Pet ID (empty = default)": "Evcil hayvan kimliği (boş = varsayılan)",
      "Walk around the widget": "Araç içinde dolaş",
      "React to AI sessions and PC load": "Yapay zekâ oturumlarına ve bilgisayar yüküne tepki ver",
      "Speech bubbles": "Konuşma balonları",
      "Quick actions & chat bar": "Hızlı eylemler ve sohbet çubuğu",
      "Sprite size": "Karakter boyutu",
      "Compact": "Sıkı",
      "Normal": "Normal",
      "Large": "Büyük"
    },
    "panel": {
      "Pat": "Sev",
      "Scan": "Tara",
      "Praise": "Öv",
      "Chat": "Sohbet",
      "Send": "Gönder"
    }
  },
  "de": {
    "strings": {
      "s.pet.title": "Desktop-Haustier",
      "s.pet.hint": "Integrierten Gemini娘-Begleiter einrichten, eigene .codex-pet.zip-Spritesheets importieren und optionalen KI-Chat aktivieren (standardmäßig aus).",
      "s.pet.defaultPet": "Standard-Haustier",
      "s.pet.upload": ".codex-pet.zip importieren…",
      "s.pet.uploaded": "Importiert: {name}",
      "s.pet.removed": "Eigenes Haustier entfernt",
      "s.pet.llmEnable": "Optionalen KI-Chat für das Desktop-Haustier aktivieren",
      "s.pet.apiUrl": "Chat-API-Adresse (OpenAI-kompatibel)",
      "s.pet.apiKey": "API-Schlüssel",
      "s.pet.removeKey": "Gespeicherten Schlüssel entfernen",
      "s.pet.model": "Modellname",
      "s.pet.systemPrompt": "Eigener Persona-Prompt (optional)",
      "s.pet.systemPromptPlaceholder": "Leer lassen für die integrierte Gemini娘-Persona",
      "w.pet.askPlaceholder": "Sag deinem Haustier etwas…",
      "w.pet.thinking": "Denkt nach…"
    },
    "catalog": {
      "Desktop pet": "Desktop-Haustier",
      "Interactive animated companion with Codex Pet spritesheets, system & AI reactions, and chat.": "Interaktiver animierter Begleiter mit Codex-Pet-Spritesheets, System- und KI-Reaktionen sowie Chat.",
      "Pet ID (empty = default)": "Haustier-ID (leer = Standard)",
      "Walk around the widget": "Im Widget umherlaufen",
      "React to AI sessions and PC load": "Auf KI-Sitzungen und PC-Last reagieren",
      "Speech bubbles": "Sprechblasen",
      "Quick actions & chat bar": "Schnellaktionen und Chatleiste",
      "Sprite size": "Sprite-Größe",
      "Compact": "Kompakt",
      "Normal": "Normal",
      "Large": "Groß"
    },
    "panel": {
      "Pat": "Streicheln",
      "Scan": "Scannen",
      "Praise": "Loben",
      "Chat": "Chat",
      "Send": "Senden"
    }
  },
  "fr": {
    "strings": {
      "s.pet.title": "Compagnon de bureau",
      "s.pet.hint": "Configurer le compagnon intégré Gemini娘, importer des feuilles .codex-pet.zip personnalisées et activer le chat IA en option (désactivé par défaut).",
      "s.pet.defaultPet": "Compagnon par défaut",
      "s.pet.upload": "Importer .codex-pet.zip…",
      "s.pet.uploaded": "Compagnon importé : {name}",
      "s.pet.removed": "Compagnon personnalisé supprimé",
      "s.pet.llmEnable": "Activer le chat IA optionnel pour le compagnon",
      "s.pet.apiUrl": "Adresse de l'API de chat (compatible OpenAI)",
      "s.pet.apiKey": "Clé API",
      "s.pet.removeKey": "Supprimer la clé enregistrée",
      "s.pet.model": "Modèle",
      "s.pet.systemPrompt": "Prompt de personnalité personnalisé (optionnel)",
      "s.pet.systemPromptPlaceholder": "Laisser vide pour utiliser la personnalité Gemini娘 intégrée",
      "w.pet.askPlaceholder": "Dire quelque chose au compagnon…",
      "w.pet.thinking": "Réflexion…"
    },
    "catalog": {
      "Desktop pet": "Compagnon de bureau",
      "Interactive animated companion with Codex Pet spritesheets, system & AI reactions, and chat.": "Compagnon animé interactif avec feuilles Codex Pet, réactions système et IA, et chat.",
      "Pet ID (empty = default)": "ID du compagnon (vide = défaut)",
      "Walk around the widget": "Se promener dans le widget",
      "React to AI sessions and PC load": "Réagir aux sessions IA et à la charge du PC",
      "Speech bubbles": "Bulles de dialogue",
      "Quick actions & chat bar": "Actions rapides et barre de chat",
      "Sprite size": "Taille du sprite",
      "Compact": "Compact",
      "Normal": "Normal",
      "Large": "Grand"
    },
    "panel": {
      "Pat": "Caresser",
      "Scan": "Scanner",
      "Praise": "Complimenter",
      "Chat": "Chat",
      "Send": "Envoyer"
    }
  },
  "es": {
    "strings": {
      "s.pet.title": "Mascota de escritorio",
      "s.pet.hint": "Configura la compañera Gemini娘 integrada, importa paquetes .codex-pet.zip personalizados y activa el chat de IA opcional (desactivado por defecto).",
      "s.pet.defaultPet": "Mascota predeterminada",
      "s.pet.upload": "Importar .codex-pet.zip…",
      "s.pet.uploaded": "Mascota importada: {name}",
      "s.pet.removed": "Mascota personalizada eliminada",
      "s.pet.llmEnable": "Activar chat de IA opcional para la mascota",
      "s.pet.apiUrl": "URL de API de chat (compatible con OpenAI)",
      "s.pet.apiKey": "Clave de API",
      "s.pet.removeKey": "Quitar la clave guardada",
      "s.pet.model": "Modelo",
      "s.pet.systemPrompt": "Instrucción de personalidad personalizada (opcional)",
      "s.pet.systemPromptPlaceholder": "Dejar en blanco para usar la personalidad de Gemini娘",
      "w.pet.askPlaceholder": "Dile algo a tu mascota…",
      "w.pet.thinking": "Pensando…"
    },
    "catalog": {
      "Desktop pet": "Mascota de escritorio",
      "Interactive animated companion with Codex Pet spritesheets, system & AI reactions, and chat.": "Compañero animado interactivo con sprites Codex Pet, reacciones del sistema e IA y chat.",
      "Pet ID (empty = default)": "ID de mascota (vacío = predeterminada)",
      "Walk around the widget": "Caminar por el widget",
      "React to AI sessions and PC load": "Reaccionar a sesiones de IA y carga del PC",
      "Speech bubbles": "Globos de diálogo",
      "Quick actions & chat bar": "Acciones rápidas y barra de chat",
      "Sprite size": "Tamaño del sprite",
      "Compact": "Compacto",
      "Normal": "Normal",
      "Large": "Grande"
    },
    "panel": {
      "Pat": "Acariciar",
      "Scan": "Escanear",
      "Praise": "Elogiar",
      "Chat": "Chat",
      "Send": "Enviar"
    }
  },
  "it": {
    "strings": {
      "s.pet.title": "Mascotte desktop",
      "s.pet.hint": "Configura la compagna Gemini娘 integrata, importa pacchetti .codex-pet.zip personalizzati e attiva la chat IA opzionale (disattivata per impostazione predefinita).",
      "s.pet.defaultPet": "Mascotte predefinita",
      "s.pet.upload": "Importa .codex-pet.zip…",
      "s.pet.uploaded": "Mascotte importata: {name}",
      "s.pet.removed": "Mascotte personalizzata rimossa",
      "s.pet.llmEnable": "Attiva chat IA opzionale per la mascotte",
      "s.pet.apiUrl": "Indirizzo API chat (compatibile OpenAI)",
      "s.pet.apiKey": "Chiave API",
      "s.pet.removeKey": "Rimuovi la chiave salvata",
      "s.pet.model": "Modello",
      "s.pet.systemPrompt": "Prompt personalità personalizzato (opzionale)",
      "s.pet.systemPromptPlaceholder": "Lascia vuoto per usare la personalità di Gemini娘",
      "w.pet.askPlaceholder": "Di' qualcosa alla tua mascotte…",
      "w.pet.thinking": "Sta pensando…"
    },
    "catalog": {
      "Desktop pet": "Mascotte desktop",
      "Interactive animated companion with Codex Pet spritesheets, system & AI reactions, and chat.": "Compagno animato interattivo con sprite Codex Pet, reazioni di sistema e IA e chat.",
      "Pet ID (empty = default)": "ID mascotte (vuoto = predefinita)",
      "Walk around the widget": "Cammina nel widget",
      "React to AI sessions and PC load": "Reagisci alle sessioni IA e al carico del PC",
      "Speech bubbles": "Fumetti",
      "Quick actions & chat bar": "Azioni rapide e barra chat",
      "Sprite size": "Dimensione sprite",
      "Compact": "Compatto",
      "Normal": "Normale",
      "Large": "Grande"
    },
    "panel": {
      "Pat": "Accarezza",
      "Scan": "Scansiona",
      "Praise": "Loda",
      "Chat": "Chat",
      "Send": "Invia"
    }
  },
  "pt": {
    "strings": {
      "s.pet.title": "Mascote de ambiente de trabalho",
      "s.pet.hint": "Configure a companheira Gemini娘 integrada, importe pacotes .codex-pet.zip personalizados e ative o chat de IA opcional (desligado por predefinição).",
      "s.pet.defaultPet": "Mascote predefinida",
      "s.pet.upload": "Importar .codex-pet.zip…",
      "s.pet.uploaded": "Mascote importada: {name}",
      "s.pet.removed": "Mascote personalizada removida",
      "s.pet.llmEnable": "Ativar chat de IA opcional para a mascote",
      "s.pet.apiUrl": "Endereço da API de chat (compatível com OpenAI)",
      "s.pet.apiKey": "Chave de API",
      "s.pet.removeKey": "Remover a chave guardada",
      "s.pet.model": "Modelo",
      "s.pet.systemPrompt": "Prompt de personalidade personalizado (opcional)",
      "s.pet.systemPromptPlaceholder": "Deixe em branco para usar a personalidade de Gemini娘",
      "w.pet.askPlaceholder": "Diga algo à sua mascote…",
      "w.pet.thinking": "A pensar…"
    },
    "catalog": {
      "Desktop pet": "Mascote de ambiente de trabalho",
      "Interactive animated companion with Codex Pet spritesheets, system & AI reactions, and chat.": "Companheira animada interativa com sprites Codex Pet, reações de sistema e IA e chat.",
      "Pet ID (empty = default)": "ID da mascote (vazio = predefinida)",
      "Walk around the widget": "Caminhar pelo widget",
      "React to AI sessions and PC load": "Reagir a sessões de IA e carga do PC",
      "Speech bubbles": "Balões de fala",
      "Quick actions & chat bar": "Ações rápidas e barra de chat",
      "Sprite size": "Tamanho do sprite",
      "Compact": "Compacto",
      "Normal": "Normal",
      "Large": "Grande"
    },
    "panel": {
      "Pat": "Acariciar",
      "Scan": "Analisar",
      "Praise": "Elogiar",
      "Chat": "Chat",
      "Send": "Enviar"
    }
  },
  "pt-BR": {
    "strings": {
      "s.pet.title": "Mascote da área de trabalho",
      "s.pet.hint": "Configure a companheira Gemini娘 integrada, importe pacotes .codex-pet.zip personalizados e ative o chat de IA opcional (desativado por padrão).",
      "s.pet.defaultPet": "Mascote padrão",
      "s.pet.upload": "Importar .codex-pet.zip…",
      "s.pet.uploaded": "Mascote importado: {name}",
      "s.pet.removed": "Mascote personalizado removido",
      "s.pet.llmEnable": "Ativar chat de IA opcional para o mascote",
      "s.pet.apiUrl": "URL da API de chat (compatível com OpenAI)",
      "s.pet.apiKey": "Chave de API",
      "s.pet.removeKey": "Remover a chave salva",
      "s.pet.model": "Modelo",
      "s.pet.systemPrompt": "Prompt de personalidade personalizado (opcional)",
      "s.pet.systemPromptPlaceholder": "Deixe em branco para usar a personalidade da Gemini娘",
      "w.pet.askPlaceholder": "Diga algo ao seu mascote…",
      "w.pet.thinking": "Pensando…"
    },
    "catalog": {
      "Desktop pet": "Mascote da área de trabalho",
      "Interactive animated companion with Codex Pet spritesheets, system & AI reactions, and chat.": "Companheiro animado interativo com sprites Codex Pet, reações do sistema e IA e chat.",
      "Pet ID (empty = default)": "ID do mascote (vazio = padrão)",
      "Walk around the widget": "Andar pelo widget",
      "React to AI sessions and PC load": "Reagir a sessões de IA e carga do PC",
      "Speech bubbles": "Balões de fala",
      "Quick actions & chat bar": "Ações rápidas e barra de chat",
      "Sprite size": "Tamanho do sprite",
      "Compact": "Compacto",
      "Normal": "Normal",
      "Large": "Grande"
    },
    "panel": {
      "Pat": "Fazer carinho",
      "Scan": "Escanear",
      "Praise": "Elogiar",
      "Chat": "Chat",
      "Send": "Enviar"
    }
  },
  "ro": {
    "strings": {
      "s.pet.title": "Animal de companie pe desktop",
      "s.pet.hint": "Configurează companionul integrat Gemini娘, importă pachete .codex-pet.zip personalizate și activează opțional chatul IA (oprit implicit).",
      "s.pet.defaultPet": "Companion implicit",
      "s.pet.upload": "Importă .codex-pet.zip…",
      "s.pet.uploaded": "Companion importat: {name}",
      "s.pet.removed": "Companion personalizat eliminat",
      "s.pet.llmEnable": "Activează chatul IA opțional pentru widgetul de companie",
      "s.pet.apiUrl": "Adresă API chat (compatibilă OpenAI)",
      "s.pet.apiKey": "Cheie API",
      "s.pet.removeKey": "Elimină cheia salvată",
      "s.pet.model": "Nume model",
      "s.pet.systemPrompt": "Prompt de personalitate (opțional)",
      "s.pet.systemPromptPlaceholder": "Lasă gol pentru personalitatea integrată Gemini娘",
      "w.pet.askPlaceholder": "Spune-i ceva companionului…",
      "w.pet.thinking": "Se gândește…"
    },
    "catalog": {
      "Desktop pet": "Animal de companie pe desktop",
      "Interactive animated companion with Codex Pet spritesheets, system & AI reactions, and chat.": "Companion animat interactiv cu sprite-uri Codex Pet, reacții de sistem și IA și chat.",
      "Pet ID (empty = default)": "ID companion (gol = implicit)",
      "Walk around the widget": "Plimbare prin widget",
      "React to AI sessions and PC load": "Reacționează la sesiuni IA și încărcarea PC",
      "Speech bubbles": "Bule de dialog",
      "Quick actions & chat bar": "Acțiuni rapide și bară de chat",
      "Sprite size": "Dimensiune sprite",
      "Compact": "Compact",
      "Normal": "Normal",
      "Large": "Mare"
    },
    "panel": {
      "Pat": "Mângâie",
      "Scan": "Scanează",
      "Praise": "Laudă",
      "Chat": "Chat",
      "Send": "Trimite"
    }
  },
  "nl": {
    "strings": {
      "s.pet.title": "Bureaublad-huisdier",
      "s.pet.hint": "Stel de ingebouwde Gemini娘-metgezel in, importeer aangepaste .codex-pet.zip-spritesheets en schakel optionele AI-chat in (standaard uit).",
      "s.pet.defaultPet": "Standaard huisdier",
      "s.pet.upload": ".codex-pet.zip importeren…",
      "s.pet.uploaded": "Geïmporteerd: {name}",
      "s.pet.removed": "Aangepast huisdier verwijderd",
      "s.pet.llmEnable": "Optionele AI-chat voor het bureaublad-huisdier inschakelen",
      "s.pet.apiUrl": "Chat-API-adres (OpenAI-compatibel)",
      "s.pet.apiKey": "API-sleutel",
      "s.pet.removeKey": "Opgeslagen sleutel verwijderen",
      "s.pet.model": "Modelnaam",
      "s.pet.systemPrompt": "Aangepaste persoonlijkheidsprompt (optioneel)",
      "s.pet.systemPromptPlaceholder": "Laat leeg voor de ingebouwde Gemini娘-persoonlijkheid",
      "w.pet.askPlaceholder": "Zeg iets tegen je huisdier…",
      "w.pet.thinking": "Aan het denken…"
    },
    "catalog": {
      "Desktop pet": "Bureaublad-huisdier",
      "Interactive animated companion with Codex Pet spritesheets, system & AI reactions, and chat.": "Interactieve geanimeerde metgezel met Codex Pet-spritesheets, systeem- en AI-reacties en chat.",
      "Pet ID (empty = default)": "Huisdier-ID (leeg = standaard)",
      "Walk around the widget": "Rondlopen in de widget",
      "React to AI sessions and PC load": "Reageren op AI-sessies en pc-belasting",
      "Speech bubbles": "Tekstballonnen",
      "Quick actions & chat bar": "Snelle acties en chatbalk",
      "Sprite size": "Spritegrootte",
      "Compact": "Compact",
      "Normal": "Normaal",
      "Large": "Groot"
    },
    "panel": {
      "Pat": "Aaien",
      "Scan": "Scannen",
      "Praise": "Prijzen",
      "Chat": "Chat",
      "Send": "Verzenden"
    }
  },
  "pl": {
    "strings": {
      "s.pet.title": "Wirtualny zwierzak",
      "s.pet.hint": "Skonfiguruj wbudowaną towarzyszkę Gemini娘, zaimportuj własne arkusze .codex-pet.zip i opcjonalnie włącz czat AI (domyślnie wyłączony).",
      "s.pet.defaultPet": "Domyślny zwierzak",
      "s.pet.upload": "Importuj .codex-pet.zip…",
      "s.pet.uploaded": "Zaimportowano: {name}",
      "s.pet.removed": "Usunięto własnego zwierzaka",
      "s.pet.llmEnable": "Włącz opcjonalny czat AI dla widżetu zwierzaka",
      "s.pet.apiUrl": "Adres API czatu (zgodny z OpenAI)",
      "s.pet.apiKey": "Klucz API",
      "s.pet.removeKey": "Usuń zapisany klucz",
      "s.pet.model": "Nazwa modelu",
      "s.pet.systemPrompt": "Własny prompt osobowości (opcjonalnie)",
      "s.pet.systemPromptPlaceholder": "Pozostaw puste, aby użyć wbudowanej osobowości Gemini娘",
      "w.pet.askPlaceholder": "Powiedz coś swojemu zwierzakowi…",
      "w.pet.thinking": "Myśli…"
    },
    "catalog": {
      "Desktop pet": "Wirtualny zwierzak",
      "Interactive animated companion with Codex Pet spritesheets, system & AI reactions, and chat.": "Interaktywny animowany towarzysz z arkuszami Codex Pet, reakcjami systemu i AI oraz czatem.",
      "Pet ID (empty = default)": "ID zwierzaka (puste = domyślny)",
      "Walk around the widget": "Spaceruj po widżecie",
      "React to AI sessions and PC load": "Reaguj na sesje AI i obciążenie PC",
      "Speech bubbles": "Dymki dialogowe",
      "Quick actions & chat bar": "Szybkie akcje i pasek czatu",
      "Sprite size": "Rozmiar postaci",
      "Compact": "Kompaktowy",
      "Normal": "Normalny",
      "Large": "Duży"
    },
    "panel": {
      "Pat": "Pogłaszcz",
      "Scan": "Skanuj",
      "Praise": "Pochwal",
      "Chat": "Czat",
      "Send": "Wyślij"
    }
  },
  "ru": {
    "strings": {
      "s.pet.title": "Питомец рабочего стола",
      "s.pet.hint": "Настройте встроенную спутницу Gemini娘, импортируйте свои пакеты .codex-pet.zip и при желании включите ИИ-чат (по умолчанию выключен).",
      "s.pet.defaultPet": "Питомец по умолчанию",
      "s.pet.upload": "Импортировать .codex-pet.zip…",
      "s.pet.uploaded": "Импортирован питомец: {name}",
      "s.pet.removed": "Пользовательский питомец удалён",
      "s.pet.llmEnable": "Включить дополнительный ИИ-чат для питомца",
      "s.pet.apiUrl": "URL чата API (совместимый с OpenAI)",
      "s.pet.apiKey": "Ключ API",
      "s.pet.removeKey": "Удалить сохранённый ключ",
      "s.pet.model": "Модель",
      "s.pet.systemPrompt": "Свой промпт характера (необязательно)",
      "s.pet.systemPromptPlaceholder": "Оставьте пустым для характера Gemini娘",
      "w.pet.askPlaceholder": "Скажите что-нибудь питомцу…",
      "w.pet.thinking": "Думает…"
    },
    "catalog": {
      "Desktop pet": "Питомец рабочего стола",
      "Interactive animated companion with Codex Pet spritesheets, system & AI reactions, and chat.": "Интерактивный анимированный спутник со спрайтами Codex Pet, реакциями на систему и ИИ и чатом.",
      "Pet ID (empty = default)": "ID питомца (пусто = по умолчанию)",
      "Walk around the widget": "Гулять по виджету",
      "React to AI sessions and PC load": "Реагировать на ИИ-сессии и нагрузку ПК",
      "Speech bubbles": "Облачка диалогов",
      "Quick actions & chat bar": "Быстрые действия и строка чата",
      "Sprite size": "Размер спрайта",
      "Compact": "Компактный",
      "Normal": "Обычный",
      "Large": "Большой"
    },
    "panel": {
      "Pat": "Погладить",
      "Scan": "Сканировать",
      "Praise": "Похвалить",
      "Chat": "Чат",
      "Send": "Отправить"
    }
  },
  "el": {
    "strings": {
      "s.pet.title": "Επιτραπέζιο κατοικίδιο",
      "s.pet.hint": "Ρυθμίστε την ενσωματωμένη συντρόφισσα Gemini娘, εισαγάγετε πακέτα .codex-pet.zip και προαιρετικά ενεργοποιήστε τη συνομιλία AI (απενεργοποιημένη εξ ορισμού).",
      "s.pet.defaultPet": "Προεπιλεγμένο κατοικίδιο",
      "s.pet.upload": "Εισαγωγή .codex-pet.zip…",
      "s.pet.uploaded": "Εισήχθη: {name}",
      "s.pet.removed": "Αφαιρέθηκε το προσαρμοσμένο κατοικίδιο",
      "s.pet.llmEnable": "Ενεργοποίηση προαιρετικής συνομιλίας AI για το κατοικίδιο",
      "s.pet.apiUrl": "Διεύθυνση API συνομιλίας (συμβατή με OpenAI)",
      "s.pet.apiKey": "Κλειδί API",
      "s.pet.removeKey": "Αφαίρεση αποθηκευμένου κλειδιού",
      "s.pet.model": "Μοντέλο",
      "s.pet.systemPrompt": "Προσαρμοσμένη προτροπή προσωπικότητας (προαιρετικό)",
      "s.pet.systemPromptPlaceholder": "Αφήστε κενό για την ενσωματωμένη προσωπικότητα Gemini娘",
      "w.pet.askPlaceholder": "Πείτε κάτι στο κατοικίδιό σας…",
      "w.pet.thinking": "Σκέφτεται…"
    },
    "catalog": {
      "Desktop pet": "Επιτραπέζιο κατοικίδιο",
      "Interactive animated companion with Codex Pet spritesheets, system & AI reactions, and chat.": "Διαδραστικός κινούμενος σύντροφος με φύλλα Codex Pet, αντιδράσεις συστήματος και AI και συνομιλία.",
      "Pet ID (empty = default)": "ID κατοικιδίου (κενό = προεπιλογή)",
      "Walk around the widget": "Περπάτημα στο widget",
      "React to AI sessions and PC load": "Αντίδραση σε συνεδρίες AI και φόρτο PC",
      "Speech bubbles": "Συννεφάκια ομιλίας",
      "Quick actions & chat bar": "Γρήγορες ενέργειες και γραμμή συνομιλίας",
      "Sprite size": "Μέγεθος sprite",
      "Compact": "Συμπαγές",
      "Normal": "Κανονικό",
      "Large": "Μεγάλο"
    },
    "panel": {
      "Pat": "Χάιδεμα",
      "Scan": "Σάρωση",
      "Praise": "Έπαινος",
      "Chat": "Συνομιλία",
      "Send": "Αποστολή"
    }
  },
  "vi": {
    "strings": {
      "s.pet.title": "Thú cưng màn hình",
      "s.pet.hint": "Thiết lập bạn đồng hành Gemini娘 tích hợp sẵn, nhập gói .codex-pet.zip tùy chỉnh và bật trò chuyện AI tùy chọn (mặc định tắt).",
      "s.pet.defaultPet": "Thú cưng mặc định",
      "s.pet.upload": "Nhập gói .codex-pet.zip…",
      "s.pet.uploaded": "Đã nhập thú cưng: {name}",
      "s.pet.removed": "Đã xóa thú cưng tùy chỉnh",
      "s.pet.llmEnable": "Bật trò chuyện AI tùy chọn cho tiện ích thú cưng",
      "s.pet.apiUrl": "Địa chỉ API trò chuyện (tương thích OpenAI)",
      "s.pet.apiKey": "Khóa API",
      "s.pet.removeKey": "Xóa khóa đã lưu",
      "s.pet.model": "Tên mô hình",
      "s.pet.systemPrompt": "Lời nhắc tính cách tùy chỉnh (tùy chọn)",
      "s.pet.systemPromptPlaceholder": "Để trống để dùng tính cách Gemini娘 mặc định",
      "w.pet.askPlaceholder": "Nhắn gì đó cho thú cưng của bạn…",
      "w.pet.thinking": "Đang suy nghĩ…"
    },
    "catalog": {
      "Desktop pet": "Thú cưng màn hình",
      "Interactive animated companion with Codex Pet spritesheets, system & AI reactions, and chat.": "Bạn đồng hành hoạt hình tương tác với bảng ảnh Codex, phản ứng hệ thống và AI cùng khung trò chuyện.",
      "Pet ID (empty = default)": "Mã thú cưng (trống = mặc định)",
      "Walk around the widget": "Đi dạo quanh tiện ích",
      "React to AI sessions and PC load": "Phản ứng với phiên AI và tải máy tính",
      "Speech bubbles": "Bong bóng thoại",
      "Quick actions & chat bar": "Thao tác nhanh và thanh trò chuyện",
      "Sprite size": "Kích thước nhân vật",
      "Compact": "Nhỏ gọn",
      "Normal": "Bình thường",
      "Large": "Lớn"
    },
    "panel": {
      "Pat": "Xoa đầu",
      "Scan": "Quét",
      "Praise": "Khen",
      "Chat": "Trò chuyện",
      "Send": "Gửi"
    }
  },
  "zh": {
    "strings": {
      "s.pet.title": "桌面宠物",
      "s.pet.hint": "配置内置的 Gemini娘 桌宠，导入自定义 .codex-pet.zip 精灵图包，并可选开启 AI 对话（默认关闭）。",
      "s.pet.defaultPet": "默认宠物",
      "s.pet.upload": "导入 .codex-pet.zip…",
      "s.pet.uploaded": "已导入宠物：{name}",
      "s.pet.removed": "已移除自定义宠物",
      "s.pet.llmEnable": "为桌面宠物启用可选 AI 对话",
      "s.pet.apiUrl": "对话 API 地址（OpenAI 兼容）",
      "s.pet.apiKey": "API 密钥",
      "s.pet.removeKey": "移除已保存密钥",
      "s.pet.model": "模型名称",
      "s.pet.systemPrompt": "自定义人设提示词（可选）",
      "s.pet.systemPromptPlaceholder": "留空以使用内置的 Gemini娘 角色人设",
      "w.pet.askPlaceholder": "和你的桌宠说点什么…",
      "w.pet.thinking": "思考中…"
    },
    "catalog": {
      "Desktop pet": "桌面宠物",
      "Interactive animated companion with Codex Pet spritesheets, system & AI reactions, and chat.": "支持 Codex Pet 精灵图包、系统与 AI 状态联动以及互动对话的桌面伙伴。",
      "Pet ID (empty = default)": "宠物 ID（留空 = 默认）",
      "Walk around the widget": "在小组件内巡逻走动",
      "React to AI sessions and PC load": "联动 AI 会话与电脑负载状态",
      "Speech bubbles": "显示对话气泡",
      "Quick actions & chat bar": "快捷互动按钮与聊天栏",
      "Sprite size": "角色尺寸",
      "Compact": "紧凑",
      "Normal": "标准",
      "Large": "较大"
    },
    "panel": {
      "Pat": "摸摸头",
      "Scan": "观测",
      "Praise": "夸夸",
      "Chat": "聊天",
      "Send": "发送"
    }
  },
  "ja": {
    "strings": {
      "s.pet.title": "デスクトップペット",
      "s.pet.hint": "内蔵の Gemini娘 コンパニオンを設定し、カスタム .codex-pet.zip をインポートして、オプションで AI チャットを有効にします（既定ではオフ）。",
      "s.pet.defaultPet": "既定のペット",
      "s.pet.upload": ".codex-pet.zip をインポート…",
      "s.pet.uploaded": "インポート完了: {name}",
      "s.pet.removed": "カスタムペットを削除しました",
      "s.pet.llmEnable": "デスクトップペットの AI チャットを有効にする",
      "s.pet.apiUrl": "チャット API URL（OpenAI 互換）",
      "s.pet.apiKey": "API キー",
      "s.pet.removeKey": "保存済みキーを削除",
      "s.pet.model": "モデル名",
      "s.pet.systemPrompt": "カスタム性格プロンプト（任意）",
      "s.pet.systemPromptPlaceholder": "空欄で内蔵の Gemini娘 ペルソナを使用",
      "w.pet.askPlaceholder": "ペットに話しかける…",
      "w.pet.thinking": "考え中…"
    },
    "catalog": {
      "Desktop pet": "デスクトップペット",
      "Interactive animated companion with Codex Pet spritesheets, system & AI reactions, and chat.": "Codex Pet スプライトシート、システム・AI 連動、チャットを備えたアニメーション相棒。",
      "Pet ID (empty = default)": "ペット ID（空欄 = 既定）",
      "Walk around the widget": "ウィジェット内を歩き回る",
      "React to AI sessions and PC load": "AI セッションと PC 負荷に反応する",
      "Speech bubbles": "吹き出しを表示",
      "Quick actions & chat bar": "クイック操作とチャットバー",
      "Sprite size": "スプライトサイズ",
      "Compact": "コンパクト",
      "Normal": "標準",
      "Large": "大"
    },
    "panel": {
      "Pat": "なでる",
      "Scan": "スキャン",
      "Praise": "ほめる",
      "Chat": "チャット",
      "Send": "送信"
    }
  },
  "ko": {
    "strings": {
      "s.pet.title": "데스크톱 펫",
      "s.pet.hint": "내장된 Gemini娘 동반자를 설정하고 사용자 지정 .codex-pet.zip 패키지를 가져오며 선택적 AI 채팅을 활성화합니다 (기본값 꺼짐).",
      "s.pet.defaultPet": "기본 펫",
      "s.pet.upload": ".codex-pet.zip 가져오기…",
      "s.pet.uploaded": "펫 가져오기 완료: {name}",
      "s.pet.removed": "사용자 지정 펫을 제거했습니다",
      "s.pet.llmEnable": "데스크톱 펫의 선택적 AI 채팅 사용",
      "s.pet.apiUrl": "채팅 API 주소 (OpenAI 호환)",
      "s.pet.apiKey": "API 키",
      "s.pet.removeKey": "저장된 키 제거",
      "s.pet.model": "모델 이름",
      "s.pet.systemPrompt": "사용자 지정 페르소나 프롬프트 (선택)",
      "s.pet.systemPromptPlaceholder": "비워 두면 내장 Gemini娘 페르소나를 사용합니다",
      "w.pet.askPlaceholder": "펫에게 말을 걸어 보세요…",
      "w.pet.thinking": "생각 중…"
    },
    "catalog": {
      "Desktop pet": "데스크톱 펫",
      "Interactive animated companion with Codex Pet spritesheets, system & AI reactions, and chat.": "Codex Pet 스프라이트, 시스템 및 AI 반응, 채팅을 지원하는 인터랙티브 애니메이션 동반자입니다.",
      "Pet ID (empty = default)": "펫 ID (비어 있음 = 기본값)",
      "Walk around the widget": "위젯 안에서 돌아다니기",
      "React to AI sessions and PC load": "AI 세션 및 PC 부하에 반응",
      "Speech bubbles": "말풍선 표시",
      "Quick actions & chat bar": "빠른 동작 및 채팅 바",
      "Sprite size": "스프라이트 크기",
      "Compact": "작게",
      "Normal": "보통",
      "Large": "크게"
    },
    "panel": {
      "Pat": "쓰다듬기",
      "Scan": "스캔",
      "Praise": "칭찬",
      "Chat": "채팅",
      "Send": "전송"
    }
  },
  "id": {
    "strings": {
      "s.pet.title": "Hewan desktop",
      "s.pet.hint": "Atur teman bawaan Gemini娘, impor paket spritesheet .codex-pet.zip kustom, dan aktifkan obrolan AI opsional (mati secara baku).",
      "s.pet.defaultPet": "Hewan baku",
      "s.pet.upload": "Impor .codex-pet.zip…",
      "s.pet.uploaded": "Hewan diimpor: {name}",
      "s.pet.removed": "Hewan kustom dihapus",
      "s.pet.llmEnable": "Aktifkan obrolan AI opsional untuk hewan desktop",
      "s.pet.apiUrl": "URL API obrolan (kompatibel OpenAI)",
      "s.pet.apiKey": "Kunci API",
      "s.pet.removeKey": "Hapus kunci tersimpan",
      "s.pet.model": "Nama model",
      "s.pet.systemPrompt": "Prompt persona kustom (opsional)",
      "s.pet.systemPromptPlaceholder": "Biarkan kosong untuk persona bawaan Gemini娘",
      "w.pet.askPlaceholder": "Katakan sesuatu pada hewanmu…",
      "w.pet.thinking": "Sedang berpikir…"
    },
    "catalog": {
      "Desktop pet": "Hewan desktop",
      "Interactive animated companion with Codex Pet spritesheets, system & AI reactions, and chat.": "Teman animasi interaktif dengan spritesheet Codex Pet, reaksi sistem dan AI, serta obrolan.",
      "Pet ID (empty = default)": "ID hewan (kosong = baku)",
      "Walk around the widget": "Berjalan di dalam widget",
      "React to AI sessions and PC load": "Bereaksi terhadap sesi AI dan beban PC",
      "Speech bubbles": "Gelembung ucapan",
      "Quick actions & chat bar": "Aksi cepat dan bilah obrolan",
      "Sprite size": "Ukuran sprite",
      "Compact": "Ringkas",
      "Normal": "Normal",
      "Large": "Besar"
    },
    "panel": {
      "Pat": "Elus",
      "Scan": "Pindai",
      "Praise": "Puji",
      "Chat": "Obrolan",
      "Send": "Kirim"
    }
  },
  "th": {
    "strings": {
      "s.pet.title": "สัตว์เลี้ยงเดสก์ท็อป",
      "s.pet.hint": "ตั้งค่าเพื่อนคู่ใจ Gemini娘 ที่ติดมาในตัว นำเข้าแพ็ก .codex-pet.zip แบบกำหนดเอง และเปิดแชท AI เสริมได้ (ปิดไว้เป็นค่าเริ่มต้น)",
      "s.pet.defaultPet": "สัตว์เลี้ยงเริ่มต้น",
      "s.pet.upload": "นำเข้า .codex-pet.zip…",
      "s.pet.uploaded": "นำเข้าแล้ว: {name}",
      "s.pet.removed": "ลบสัตว์เลี้ยงที่กำหนดเองแล้ว",
      "s.pet.llmEnable": "เปิดแชท AI เสริมสำหรับวิดเจ็ตสัตว์เลี้ยง",
      "s.pet.apiUrl": "ที่อยู่ API แชท (รองรับ OpenAI)",
      "s.pet.apiKey": "คีย์ API",
      "s.pet.removeKey": "ลบคีย์ที่บันทึกไว้",
      "s.pet.model": "ชื่อโมเดล",
      "s.pet.systemPrompt": "คำสั่งบุคลิกแบบกำหนดเอง (ไม่บังคับ)",
      "s.pet.systemPromptPlaceholder": "เว้นว่างไว้เพื่อใช้บุคลิก Gemini娘 ในตัว",
      "w.pet.askPlaceholder": "พิมพ์คุยกับสัตว์เลี้ยงของคุณ…",
      "w.pet.thinking": "กำลังคิด…"
    },
    "catalog": {
      "Desktop pet": "สัตว์เลี้ยงเดสก์ท็อป",
      "Interactive animated companion with Codex Pet spritesheets, system & AI reactions, and chat.": "เพื่อนแอนิเมชันโต้ตอบได้พร้อมสไปรต์ Codex Pet การตอบสนองต่อระบบและ AI รวมถึงแชท",
      "Pet ID (empty = default)": "รหัสสัตว์เลี้ยง (ว่าง = ค่าเริ่มต้น)",
      "Walk around the widget": "เดินไปมาในวิดเจ็ต",
      "React to AI sessions and PC load": "ตอบสนองต่อเซสชัน AI และโหลดเครื่อง",
      "Speech bubbles": "บอลลูนข้อความ",
      "Quick actions & chat bar": "ปุ่มโต้ตอบด่วนและแถบแชท",
      "Sprite size": "ขนาดตัวละคร",
      "Compact": "กะทัดรัด",
      "Normal": "ปกติ",
      "Large": "ใหญ่"
    },
    "panel": {
      "Pat": "ลูบหัว",
      "Scan": "สแกน",
      "Praise": "ชมเชย",
      "Chat": "แชท",
      "Send": "ส่ง"
    }
  },
  "uk": {
    "strings": {
      "s.pet.title": "Улюбленець робочого столу",
      "s.pet.hint": "Налаштуйте вбудовану супутницю Gemini娘, імпортуйте власні пакети .codex-pet.zip і за потреби увімкніть ШІ-чат (типово вимкнено).",
      "s.pet.defaultPet": "Улюбленець за замовчуванням",
      "s.pet.upload": "Імпортувати .codex-pet.zip…",
      "s.pet.uploaded": "Імпортовано: {name}",
      "s.pet.removed": "Власного улюбленця видалено",
      "s.pet.llmEnable": "Увімкнути додатковий ШІ-чат для віджета улюбленця",
      "s.pet.apiUrl": "Адреса API чату (сумісна з OpenAI)",
      "s.pet.apiKey": "Ключ API",
      "s.pet.removeKey": "Видалити збережений ключ",
      "s.pet.model": "Модель",
      "s.pet.systemPrompt": "Власний промпт характеру (необов'язково)",
      "s.pet.systemPromptPlaceholder": "Залиште порожнім для характеру Gemini娘",
      "w.pet.askPlaceholder": "Скажіть щось улюбленцю…",
      "w.pet.thinking": "Думає…"
    },
    "catalog": {
      "Desktop pet": "Улюбленець робочого столу",
      "Interactive animated companion with Codex Pet spritesheets, system & AI reactions, and chat.": "Інтерактивний анімований супутник зі спрайтами Codex Pet, реакціями на систему й ШІ та чатом.",
      "Pet ID (empty = default)": "ID улюбленця (порожньо = за замовчуванням)",
      "Walk around the widget": "Гуляти по віджету",
      "React to AI sessions and PC load": "Реагувати на ШІ-сесії та навантаження ПК",
      "Speech bubbles": "Хмарки діалогів",
      "Quick actions & chat bar": "Швидкі дії та панель чату",
      "Sprite size": "Розмір спрайта",
      "Compact": "Компактний",
      "Normal": "Звичайний",
      "Large": "Великий"
    },
    "panel": {
      "Pat": "Погладити",
      "Scan": "Сканувати",
      "Praise": "Похвалити",
      "Chat": "Чат",
      "Send": "Надіслати"
    }
  },
  "hi": {
    "strings": {
      "s.pet.title": "डेस्कटॉप पालतू",
      "s.pet.hint": "अंतर्निहित Gemini娘 साथी को कॉन्फ़िगर करें, कस्टम .codex-pet.zip पैकेज आयात करें, और वैकल्पिक AI चैट सक्षम करें (डिफ़ॉल्ट रूप से बंद)।",
      "s.pet.defaultPet": "डिफ़ॉल्ट पालतू",
      "s.pet.upload": ".codex-pet.zip आयात करें…",
      "s.pet.uploaded": "आयातित पालतू: {name}",
      "s.pet.removed": "कस्टम पालतू हटाया गया",
      "s.pet.llmEnable": "डेस्कटॉप पालतू विजेट के लिए वैकल्पिक AI चैट सक्षम करें",
      "s.pet.apiUrl": "चैट API पता (OpenAI संगत)",
      "s.pet.apiKey": "API कुंजी",
      "s.pet.removeKey": "सहेजी गई कुंजी हटाएँ",
      "s.pet.model": "मॉडल नाम",
      "s.pet.systemPrompt": "कस्टम व्यक्तित्व प्रॉम्प्ट (वैकल्पिक)",
      "s.pet.systemPromptPlaceholder": "अंतर्निहित Gemini娘 व्यक्तित्व के लिए खाली छोड़ें",
      "w.pet.askPlaceholder": "अपने साथी से कुछ कहें…",
      "w.pet.thinking": "सोच रहा है…"
    },
    "catalog": {
      "Desktop pet": "डेस्कटॉप पालतू",
      "Interactive animated companion with Codex Pet spritesheets, system & AI reactions, and chat.": "Codex Pet स्प्राइटशीट, सिस्टम व AI प्रतिक्रियाओं और चैट के साथ इंटरैक्टिव एनिमेटेड साथी।",
      "Pet ID (empty = default)": "पालतू ID (खाली = डिफ़ॉल्ट)",
      "Walk around the widget": "विजेट में टहलें",
      "React to AI sessions and PC load": "AI सत्र और PC लोड पर प्रतिक्रिया दें",
      "Speech bubbles": "संवाद बुलबुले",
      "Quick actions & chat bar": "त्वरित क्रियाएँ और चैट बार",
      "Sprite size": "स्प्राइट आकार",
      "Compact": "संक्षिप्त",
      "Normal": "सामान्य",
      "Large": "बड़ा"
    },
    "panel": {
      "Pat": "थपथपाएँ",
      "Scan": "स्कैन",
      "Praise": "सराहना",
      "Chat": "चैट",
      "Send": "भेजें"
    }
  },
  "cs": {
    "strings": {
      "s.pet.title": "Mazlíček na plochu",
      "s.pet.hint": "Nastavte vestavěnou společnici Gemini娘, importujte vlastní balíčky .codex-pet.zip a volitelně zapněte AI chat (výchozí vypnuto).",
      "s.pet.defaultPet": "Výchozí mazlíček",
      "s.pet.upload": "Importovat .codex-pet.zip…",
      "s.pet.uploaded": "Importován mazlíček: {name}",
      "s.pet.removed": "Vlastní mazlíček odebrán",
      "s.pet.llmEnable": "Povolit volitelný AI chat pro widget mazlíčka",
      "s.pet.apiUrl": "Adresa API chatu (kompatibilní s OpenAI)",
      "s.pet.apiKey": "API klíč",
      "s.pet.removeKey": "Odebrat uložený klíč",
      "s.pet.model": "Název modelu",
      "s.pet.systemPrompt": "Vlastní prompt osobnosti (volitelné)",
      "s.pet.systemPromptPlaceholder": "Ponechte prázdné pro vestavěnou osobnost Gemini娘",
      "w.pet.askPlaceholder": "Řekněte něco svému mazlíčkovi…",
      "w.pet.thinking": "Přemýšlí…"
    },
    "catalog": {
      "Desktop pet": "Mazlíček na plochu",
      "Interactive animated companion with Codex Pet spritesheets, system & AI reactions, and chat.": "Interaktivní animovaný společník se sprity Codex Pet, reakcemi na systém a AI a chatem.",
      "Pet ID (empty = default)": "ID mazlíčka (prázdné = výchozí)",
      "Walk around the widget": "Procházet se ve widgetu",
      "React to AI sessions and PC load": "Reagovat na AI relace a zátěž PC",
      "Speech bubbles": "Bubliny s řečí",
      "Quick actions & chat bar": "Rychlé akce a lišta chatu",
      "Sprite size": "Velikost spritu",
      "Compact": "Kompaktní",
      "Normal": "Normální",
      "Large": "Velký"
    },
    "panel": {
      "Pat": "Pohladit",
      "Scan": "Skenovat",
      "Praise": "Pochválit",
      "Chat": "Chat",
      "Send": "Odeslat"
    }
  },
  "ar": {
    "strings": {
      "s.pet.title": "أليف سطح المكتب",
      "s.pet.hint": "إعداد الرفيقة المدمجة Gemini娘 واستيراد حزم .codex-pet.zip المخصصة وتفعيل دردشة الذكاء الاصطناعي الاختيارية (معطلة افتراضياً).",
      "s.pet.defaultPet": "الأليف الافتراضي",
      "s.pet.upload": "استيراد .codex-pet.zip…",
      "s.pet.uploaded": "تم استيراد الأليف: {name}",
      "s.pet.removed": "تمت إزالة الأليف المخصص",
      "s.pet.llmEnable": "تفعيل دردشة الذكاء الاصطناعي الاختيارية لأداة الأليف",
      "s.pet.apiUrl": "عنوان واجهة برمجة الدردشة (متوافق مع OpenAI)",
      "s.pet.apiKey": "مفتاح API",
      "s.pet.removeKey": "إزالة المفتاح المحفوظ",
      "s.pet.model": "اسم النموذج",
      "s.pet.systemPrompt": "توجيه الشخصية المخصص (اختياري)",
      "s.pet.systemPromptPlaceholder": "اتركه فارغاً لاستخدام شخصية Gemini娘 المدمجة",
      "w.pet.askPlaceholder": "قل شيئاً لأليفك…",
      "w.pet.thinking": "يفكر…"
    },
    "catalog": {
      "Desktop pet": "أليف سطح المكتب",
      "Interactive animated companion with Codex Pet spritesheets, system & AI reactions, and chat.": "رفيق متحرك تفاعلي مع حزم Codex Pet وتفاعلات النظام والذكاء الاصطناعي والدردشة.",
      "Pet ID (empty = default)": "معرّف الأليف (فارغ = افتراضي)",
      "Walk around the widget": "التجول داخل الأداة",
      "React to AI sessions and PC load": "التفاعل مع جلسات الذكاء الاصطناعي وحمل الحاسوب",
      "Speech bubbles": "فقاعات الكلام",
      "Quick actions & chat bar": "إجراءات سريعة وشريط الدردشة",
      "Sprite size": "حجم الشخصية",
      "Compact": "مدمج",
      "Normal": "عادي",
      "Large": "كبير"
    },
    "panel": {
      "Pat": "تربيت",
      "Scan": "فحص",
      "Praise": "مدح",
      "Chat": "دردشة",
      "Send": "إرسال"
    }
  },
  "zh-Hant": {
    "strings": {
      "s.pet.title": "桌面寵物",
      "s.pet.hint": "設定內建的 Gemini娘 桌寵，匯入自訂 .codex-pet.zip 精靈圖包，並可選啟用 AI 對話（預設關閉）。",
      "s.pet.defaultPet": "預設寵物",
      "s.pet.upload": "匯入 .codex-pet.zip…",
      "s.pet.uploaded": "已匯入寵物：{name}",
      "s.pet.removed": "已移除自訂寵物",
      "s.pet.llmEnable": "為桌面寵物啟用可選 AI 對話",
      "s.pet.apiUrl": "對話 API 位址（OpenAI 相容）",
      "s.pet.apiKey": "API 金鑰",
      "s.pet.removeKey": "移除已儲存的金鑰",
      "s.pet.model": "模型名稱",
      "s.pet.systemPrompt": "自訂人設提示詞（可選）",
      "s.pet.systemPromptPlaceholder": "留空以使用內建的 Gemini娘 角色人設",
      "w.pet.askPlaceholder": "和你的桌寵說點什麼…",
      "w.pet.thinking": "思考中…"
    },
    "catalog": {
      "Desktop pet": "桌面寵物",
      "Interactive animated companion with Codex Pet spritesheets, system & AI reactions, and chat.": "支援 Codex Pet 精靈圖包、系統與 AI 狀態聯動以及互動對話的桌面夥伴。",
      "Pet ID (empty = default)": "寵物 ID（留空 = 預設）",
      "Walk around the widget": "在小工具內巡邏走動",
      "React to AI sessions and PC load": "聯動 AI 工作階段與電腦負載狀態",
      "Speech bubbles": "顯示對話氣泡",
      "Quick actions & chat bar": "快捷互動按鈕與聊天列",
      "Sprite size": "角色尺寸",
      "Compact": "緊湊",
      "Normal": "標準",
      "Large": "較大"
    },
    "panel": {
      "Pat": "摸摸頭",
      "Scan": "觀測",
      "Praise": "誇誇",
      "Chat": "聊天",
      "Send": "傳送"
    }
  }
}));
