import { RECIST } from './recist'

/* Centralized Polish UI copy grouped by screen and workflow panel */
export const TEXTS = {
  /* Login and SSO authentication strings */
  login: {
    logoAlt: 'Onco Support',
    title: 'Witaj w systemie!',
    ssoButton: 'Zaloguj się kontem służbowym WIM',
    ssoButtonLoading: 'Logowanie...',
    ssoError: 'Nie udało się zalogować przez SSO. Spróbuj ponownie.',
    helpText: 'Problem z logowaniem? Skontaktuj się z działem IT.'
  },
  /* Dashboard filters, search, status badges, and empty/loading states */
  dashboard: {
    searchLabel: 'Wyszukaj pacjenta',
    searchPlaceholder: 'Imię, nazwisko lub ID pacjenta',
    searchButton: 'Szukaj',
    clearSearchLabel: 'Wyczyść wyszukiwanie',
    clearFiltersLabel: 'Wyczyść filtry i wyszukiwanie',
    refreshLabel: 'Odśwież listę',
    latestUpdates: 'Najnowsze aktualizacje',
    lastSyncPrefix: 'Ostatnia aktualizacja:',
    emptyState: 'Brak badań spełniających wybrane kryteria.',
    loadingState: 'Wczytywanie badań…',
    filters: {
      action_required: 'Wymagające działania',
      error: 'Błędy analizy',
      computing: 'W kolejce i w analizie',
      approved: 'Zatwierdzone'
    },
    statuses: {
      queued: 'W kolejce',
      computing: 'Analiza w toku',
      action_required: 'Wymaga działania',
      approved: 'Zatwierdzone',
      error: 'Błąd analizy'
    }
  },
  /* Timepoint workstation strings: header, observation list, report viewer, history chart, panel, and dialogs */
  timepoint: {
    unitMm: 'mm',
    tooSmallShort: `≤${RECIST.tooSmallDefaultMm} mm`,
    notEvaluatedShort: 'NE',
    emptyValue: '-',
    loadingTimepoint: 'Wczytywanie badania…',
    sexLabels: {
      M: 'Mężczyzna',
      F: 'Kobieta',
      OTHER: 'Inna płeć',
      UNKNOWN: 'Płeć nieznana'
    },
    notFound: {
      title: 'Nie znaleziono badania',
      description: 'Wybrane badanie nie istnieje lub nie masz do niego dostępu.',
      backButton: 'Wróć do pulpitu'
    },
    /* Patient banner, treatment line selector, summary CTA, and collapsible timeline */
    header: {
      backToDashboard: 'Pulpit',
      agePrefix: 'lat',
      treatmentLabel: 'Linia leczenia',
      summaryButton: 'Podsumowanie zmian',
      summaryDisabledTooltip:
        'Zatwierdź wszystkie obserwacje i zakończ edycję, aby przejść do podsumowania',
      timelineTitle: 'Oś badań',
      moreTimepointsSuffix: 'innych',
      pinTimepointLabel: 'Przypnij badanie do osi',
      unpinTimepointLabel: 'Odepnij badanie z osi',
      roles: {
        baseline: 'Baseline',
        nadir: 'Nadir',
        previous: 'Poprzednie',
        current: 'Aktualne'
      }
    },
    /* Grouped lesion list, pending filter, verification badges, and unequivocal progression toggle */
    observations: {
      addButton: 'Dodaj',
      filterAll: 'Wszystkie',
      filterPending: 'Do weryfikacji',
      aiPendingInfo: 'Lista obserwacji pojawi się po zakończeniu analizy AI.',
      emptyPending: 'Wszystkie obserwacje zostały zweryfikowane.',
      emptyAll: 'Brak obserwacji. Zaznacz fragment opisu lub kliknij Dodaj.',
      untitled: 'Nowa obserwacja',
      lymphNodeTag: 'Węzeł chłonny',
      unequivocalProgressionLabel: 'Progresja nietargetowych',
      unequivocalProgressionTitle: 'Jednoznaczna progresja zmian nietargetowych',
      sections: {
        target: 'Targetowe',
        nontarget: 'Nietargetowe',
        new: 'Nowe / Do klasyfikacji'
      },
      verification: {
        approved: 'Zatwierdzona',
        missing_data: 'Brak pomiaru',
        ai_proposal: 'Propozycja AI'
      }
    },
    /* Radiology report viewer and text-selection quoting actions */
    viewer: {
      title: 'Opis radiologa',
      attachSpanLabel: 'Przypnij zaznaczony fragment do obserwacji',
      createFromSpanLabel: 'Utwórz nową obserwację z zaznaczonego fragmentu',
      moreDotsLabel: 'Pokaż wszystkie obserwacje w tej linii'
    },
    /* Lesion history chart and status timeline */
    history: {
      empty: 'Pierwsza obserwacja tej zmiany (brak wcześniejszych pomiarów).',
      nontargetTitle: 'Historia statusu zmiany',
      numericTitle: 'Historia pomiarów',
      baselineShort: 'Baseline:',
      nadirShort: 'Nadir:',
      tooltipSeries: 'Wymiar',
      chartAriaLabel: 'Wykres historii wymiaru zmiany',
      showKeyPoints: 'Pokaż tylko kluczowe punkty',
      showAllPointsPrefix: 'Pokaż pełną historię',
      roles: {
        baseline: 'Baseline',
        nadir: 'Nadir',
        previous: 'Poprzednie',
        current: 'Aktualne'
      },
      nontargetShort: {
        present: 'Obecna',
        absent: 'Zniknęła',
        not_evaluated: 'NE'
      }
    },
    /* Inspector/editor panel: AI states, RECIST validation errors, form fields, and dictionaries */
    panel: {
      aiProcessingTitle: 'Trwa analiza opisu przez AI…',
      aiProcessingDescription:
        'Możesz już czytać opis radiologiczny po lewej stronie. Jeśli nie chcesz czekać, możesz przerwać analizę i uzupełnić badanie ręcznie.',
      abortAiButton: 'Przerwij i uzupełnij ręcznie',
      aiFailedTitle: 'Nie udało się wyekstrahować zmian',
      aiFailedDescription:
        'Usługa AI zwróciła błąd. Możesz ponowić analizę albo wprowadzić obserwacje ręcznie na podstawie opisu.',
      retryAiButton: 'Ponów analizę',
      manualEntryButton: 'Wprowadź ręcznie',
      emptySelectionTitle: 'Wybierz obserwację z listy po lewej',
      emptySelectionDescription:
        'Możesz też zaznaczyć dowolny fragment opisu radiologicznego i kliknąć +, aby utworzyć nową obserwację.',
      readTitle: 'Szczegóły obserwacji',
      editTitle: 'Edycja obserwacji',
      newTitle: 'Nowa obserwacja',
      aiConfidenceLabel: 'Pewność AI',
      aiWarnings: {
        AMBIGUOUS_MEASUREMENT: 'Niejednoznaczny pomiar w opisie',
        MISSING_MEASUREMENT: 'Brak jednoznacznego wymiaru w opisie',
        UNKNOWN_ORGAN: 'Niepewna lokalizacja anatomiczna',
        CONFLICTING_LESION_TYPE: 'Niejednoznaczny typ zmiany (target / nietarget)',
        LOW_CONFIDENCE: 'Niska pewność ekstrakcji - wymagana uważna weryfikacja'
      },
      missingNameError: 'Podaj nazwę obserwacji, aby ją zaakceptować.',
      targetLimitError: `Osiągnięto limit RECIST 1.1 (maksymalnie ${RECIST.maxTargetLesions} zmian targetowych). Zmień typ obserwacji lub usuń inną zmianę targetową.`,
      organTargetLimitError: `Osiągnięto limit RECIST 1.1 (maksymalnie ${RECIST.maxTargetPerOrgan} zmiany targetowe w tym samym narządzie - płuca i węzły chłonne liczone są łącznie).`,
      missingLongAxisError:
        'Podaj całkowity wymiar osi długiej (mm) albo zaznacz „Zbyt mała do pomiaru” / „Nie do oceny (NE)”.',
      missingShortAxisError:
        'Dla węzła chłonnego podaj całkowity wymiar osi krótkiej (mm) albo zaznacz „Zbyt mała do pomiaru” / „Nie do oceny (NE)”.',
      nameLabel: 'Nazwa obserwacji',
      namePlaceholder: 'np. Naciek śródpiersia',
      organLabel: 'Organ / lokalizacja',
      typeLabel: 'Typ obserwacji',
      lymphNodeLabel: 'Węzeł chłonny (do oceny RECIST brana jest oś krótka)',
      lymphNodeBadge: 'Węzeł chłonny',
      nontargetStatusLabel: 'Ocena zmiany nietargetowej',
      tooSmallLabel: `Zbyt mała do pomiaru (do sumy RECIST przyjęte zostanie ${RECIST.tooSmallDefaultMm} mm)`,
      tooSmallReadValue: `Zbyt mała do pomiaru (RECIST: ${RECIST.tooSmallDefaultMm} mm)`,
      notEvaluatedLabel: 'Nie do oceny w tym badaniu (NE)',
      notEvaluatedReadValue: 'Nie do oceny w tym badaniu (NE)',
      longAxisLabel: 'Oś długa (mm)',
      shortAxisLabel: 'Oś krótka (mm)',
      recistPrimaryTag: 'RECIST',
      linkedSpansTitle: 'Powiązane fragmenty opisu',
      linkedSpansEmpty: 'Zaznacz fragment w opisie po lewej i kliknij +, aby go przypiąć.',
      linkedSpansEmptyRead: 'Brak powiązanych fragmentów opisu.',
      focusSpanTitle: 'Przewiń opis do tego fragmentu',
      removeSpanLabel: 'Odepnij fragment',
      notesLabel: 'Notatka lekarza',
      notesPlaceholder: 'Opcjonalna uwaga kliniczna...',
      editButton: 'Edytuj',
      rejectButton: 'Odrzuć',
      deleteButton: 'Usuń',
      cancelButton: 'Anuluj',
      acceptButton: 'Akceptuj',
      organs: [
        'Śródpiersie',
        'Płuco lewe',
        'Płuco prawe',
        'Wątroba',
        'Węzły chłonne',
        'Opłucna',
        'Inny'
      ],
      observationTypes: {
        target: 'Zmiana targetowa',
        nontarget: 'Zmiana nietargetowa',
        new: 'Nowa zmiana'
      },
      nontargetStatuses: {
        present: 'Obecna',
        absent: 'Zniknęła',
        not_evaluated: 'Nie do oceny (NE)'
      }
    },
    /* Confirmation dialogs for destructive actions, unsaved edits, and AI extraction control */
    confirmDialog: {
      deleteTitle: 'Usunąć obserwację?',
      deleteDescription:
        'Obserwacja zostanie usunięta z bieżącego badania wraz z powiązanymi fragmentami opisu.',
      deleteConfirm: 'Usuń obserwację',
      rejectTitle: 'Odrzucić propozycję AI?',
      rejectDescription: 'Propozycja zostanie usunięta z listy obserwacji dla tego badania.',
      rejectConfirm: 'Odrzuć propozycję',
      cancelTitle: 'Anulować zmiany?',
      cancelDescription:
        'Wprowadzone zmiany w tej obserwacji zostaną odrzucone i nie zostaną zapisane.',
      cancelConfirm: 'Odrzuć zmiany',
      leaveEditTitle: 'Masz niezapisane zmiany',
      leaveEditDescription:
        'Zmiany wprowadzone w bieżącej obserwacji nie zostały jeszcze zaakceptowane. Czy chcesz je odrzucić i przejść dalej?',
      leaveEditConfirm: 'Odrzuć i przejdź',
      stayInEdit: 'Wróć do edycji',
      abortAiTitle: 'Przerwać analizę AI?',
      abortAiDescription:
        'Automatyczna analiza tego badania zostanie przerwana. Z poprzedniego badania zostaną wczytane szablony zmian do ręcznego uzupełnienia wymiarów.',
      abortAiBaselineDescription:
        'Automatyczna analiza tego badania zostanie przerwana i przejdziesz do ręcznego wprowadzania obserwacji.',
      abortAiConfirm: 'Przerwij i uzupełnij ręcznie',
      keepEditing: 'Wróć'
    }
  },
  /* Summary screen strings: lesion comparison table, RECIST evaluation card, doctor note, and confirmation */
  summary: {
    loading: 'Wczytywanie podsumowania badania…',
    notFound: {
      title: 'Nie znaleziono podsumowania badania',
      description: 'Wybrane badanie nie istnieje lub nie masz do niego dostępu.',
      backButton: 'Wróć do pulpitu'
    },
    header: {
      backToTimepoint: 'Powrót'
    },
    /* Lesion table and note tooltip */
    table: {
      title: 'Przebieg zmian w leczeniu',
      empty: 'Brak zarejestrowanych zmian w tej linii leczenia.',
      goToObservation: 'Przejdź do obserwacji w badaniu',
      missingMeasurement: 'Brak pomiaru',
      observationNoteLabel: 'Notatka do obserwacji',
      columns: {
        lesion: 'Obserwacja',
        baseline: 'Baseline',
        nadir: 'Nadir',
        previous: 'Poprzednio',
        current: 'Aktualnie',
        assessment: 'Ocena',
        action: 'Akcja'
      },
      groups: {
        target: 'Zmiany targetowe',
        nontarget: 'Zmiany nietargetowe',
        new: 'Nowe zmiany'
      }
    },
    /* RECIST 1.1 response summary, clinician note controls, blocking issues, and study sign-off */
    recistCard: {
      title: 'RECIST 1.1',
      sldBaseline: 'SLD baseline',
      sldNadir: 'SLD nadir',
      sldCurrent: 'SLD aktualnie',
      criteria: {
        fromBaseline: 'Od Baseline',
        fromNadir: 'Od Nadir',
        target: 'Zmiany targetowe',
        nontarget: 'Zmiany nietargetowe',
        newLesions: 'Nowe zmiany',
        unequivocalProgression: 'Jednoznaczna progresja zmian nietargetowych'
      },
      newLesionsDetected: 'Wykryto',
      newLesionsNone: 'Brak',
      notApplicable: 'Brak / n/d',
      yesLabel: 'Tak',
      evaluations: {
        CR: 'CR',
        PR: 'PR',
        SD: 'SD',
        PD: 'PD',
        NE: 'NE',
        NON_CR_PD: 'Non-CR / Non-PD'
      },
      evaluatedTargetsSuffix: 'ocenionych',
      noteLabel: 'Notatka lekarza',
      notePlaceholder: 'Opcjonalna uwaga kliniczna...',
      addNoteButton: 'Dodaj notatkę',
      editNoteButton: 'Edytuj notatkę',
      saveNoteButton: 'Zapisz',
      savingNoteButton: 'Zapisywanie…',
      cancelNoteButton: 'Anuluj',
      deleteNoteButton: 'Usuń notatkę',
      deleteNoteDialog: {
        title: 'Usunąć notatkę lekarza?',
        description: 'Treść notatki zostanie trwale usunięta z podsumowania tego badania.',
        confirmLabel: 'Usuń',
        cancelLabel: 'Anuluj'
      },
      blockingTitle: 'Wymaga weryfikacji przed zatwierdzeniem',
      confirmButton: 'Zatwierdź i zapisz',
      confirmingButton: 'Zapisywanie…',
      approvedBanner: 'Badanie zostało zatwierdzone',
      confirmDialog: {
        title: 'Zatwierdzić ocenę badania?',
        description:
          'Zostanie zapisana końcowa ocena RECIST 1.1, a status badania zmieni się na zatwierdzony.',
        confirmLabel: 'Zatwierdź i zapisz',
        cancelLabel: 'Anuluj'
      }
    }
  }
} as const
