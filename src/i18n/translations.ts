/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Full EN / FR translation strings for NashGlam Lashes.
 */

export type Lang = 'en' | 'fr';

export const translations = {
  en: {
    // ── HEADER ──────────────────────────────────────────────────────────────
    header: {
      brand: 'NASHGLAM',
      brandAccent: 'LASHES',
      navWelcome: 'WELCOME',
      navShop: 'LASH CARE',
      navServices: 'SERVICES',
      navGallery: 'GALLERY',
      navReviews: 'REVIEWS',
      menu: 'Menu',
      navReserve: 'RESERVE SLOT',
      bookNow: 'BOOK NOW',
      marquee1: 'GRAND OPENING: NashGlam Lash Studio is now fully based in Terrebonne!',
      marquee2: 'Lash extensions crafted with care, from a home studio in Terrebonne!',
      toggleLight: 'Switch to Light Mode',
      toggleDark: 'Switch to Dark Mode',
    },

    // ── HERO ────────────────────────────────────────────────────────────────
    hero: {
      tag: 'Terrebonne Home Lash Studio',
      title: 'Crafted',
      titleAccent: 'Elegance',
      subtitle: 'Custom lash extensions crafted with care.',
      ctaPrimary: 'DESIGN YOUR SET',
      ctaSecondary: 'SERVICES & PRICES',
      scrollLabel: 'Scroll to Discover',
    },

    // ── CATALOG / CLEAN KIT ─────────────────────────────────────────────────
    catalog: {
      badge: 'Hygiene Essentials',
      title: 'NashGlam Lash Clean Kit',
      subtitle:
        'Maintain professional retention after your appointments. Our oil-free cleansing solution works to preserve fiber bonds and keep your lashes fluffy and clean.',
      inStudio: 'Available for purchase in-studio',
      inStudioNote: 'Add it to your appointment during your visit',
      bestSeller: '★ BEST-SELLER',
      formula: 'pH 5.5 Tear-Free Formula',
      retentionMaximizer: 'RETENTION MAXIMIZER',
      productName: 'Lash Cleaning Package',
      description:
        'Expertly formulated to eliminate make-up residues, oils, and environmental build-up while extending extension retention up to 4+ weeks.',
      inclusionsLabel: 'PACKAGE INCLUSIONS:',
      benefits: [
        'Deep cleansing bubble wash (60ml foaming bottle)',
        'Ultra-soft customized antimicrobial washing brush',
        'Two long-retention extension lash spoolies',
        'Elegant protective travel protection pouch',
      ],
    },

    // ── BOOKING FORM ────────────────────────────────────────────────────────
    booking: {
      badge: 'Booking Concierge',
      titleForm: 'Reserve Your Lash Therapy',
      titleDeposit: 'Secure Booking Deposit',
      descForm:
        'Each session includes a customized lash-bed diagnostic consultation, relaxing underbed collagen gel pads, micro-fanned lash mapping, and ultimate safety care.',
      descDeposit: (amount: string) =>
        `To hold your appointment with Nash, a non-refundable ${amount} deposit is required.`,
      step1: '1. SELECT TREATMENT LOOK',
      step2: '2. SELECT BOOKING DATE',
      step3: '3. CHOOSE TIME',
      step4: '4. GUEST INTAKE DETAILS',
      confirm: 'Confirm',
      editDetails: '← Edit Intake Details',
      namePlaceholder: 'Your Full Name *',
      emailPlaceholder: 'Email Address *',
      phonePlaceholder: 'Mobile Phone Number *',
      notesPlaceholder:
        'Consultation notes, lash allergies, requested curl mapping details (optional)...',
      months: ['January','February','March','April','May','June','July','August','September','October','November','December'],
      monthsShort: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
      weekdays: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],
      reservationSummary: '★ RESERVATION INFORMATION SUMMARY ★',
      lashLook: 'LASH LOOK TREATMENT',
      dateTime: 'DATE & TIME',
      masterStylist: 'MASTER STYLIST',
      leadStylist: 'Lead Stylist & Owner',
      depositPolicy: '★ DEPOSIT POLICY ★',
      depositText: (amount: string) =>
        `A <strong>${amount} deposit</strong> is required to confirm your styled appointment. This deposit is <strong>non-refundable but transferable to a rescheduled appointment with 24 hours notice</strong>. If you reschedule prior to 24 hours before your booking, the ${amount} applies to your newly selected slot. However, if you cancel or reschedule late, the deposit will not be returned or applied.`,
      pleaseRead: 'PLEASE READ before proceeding!',
      securedDeposit: 'No payment on this website',
      cashmere: 'Formaldehyde-free luxury cashmere silk lashes.',
      getBooked: "Let's get you booked!",
      alertSelectProduct: 'Please select a lash look model style first.',
      alertName: 'Please enter your name.',
      alertEmail: 'Please enter a valid email address.',
      alertPhone: 'Please enter your phone contact details.',
      alertContactDetails: 'Please provide name, email, and phone contact details to secure the booking.',
      // Voucher
      appointmentConfirmed: 'Appointment Confirmed!',
      voucherEmailSent: 'We sent your confirmation to',
      voucherRead: 'Read your voucher below.',
      voucherHeader: 'LASH STUDIO VOUCHER',
      paidDeposit: 'PAID DEPOSIT',
      treatmentArtist: 'TREATMENT & ARTIST',
      stylist: 'Stylist:',
      scheduledDate: 'SCHEDULED DATE',
      arrivalTime: 'ARRIVAL TIME',
      guestDetails: 'GUEST DETAILS',
      billingSummary: 'BILLING SUMMARY',
      treatmentPrice: 'Treatment Set Price:',
      depositPaid: 'Deposit Secured/Paid:',
      remainingDue: 'Remaining Salon Due:',
      depositNote: '* Policy: Deposit is non-refundable but transferable to a rescheduled appointment with 24 hours notice.',
      addToCalendar: 'ADD TO CALENDAR (.ICS)',
      bookAnother: 'Book Another Treatment Slot Or Service',
      mins: 'mins',
      payTitle: (amount: string) => `Send your ${amount} deposit by Interac e-Transfer`,
      paySteps: [
        'Press the button below. Your time is held right away.',
        'We show you the e-Transfer email and your booking number.',
        'In your banking app or website, choose Interac e-Transfer and send the deposit to that email.',
        'Write your booking number in the message, so we know the deposit is yours.',
        'Once we receive it, your appointment is confirmed and you can see the studio address under "Manage existing appointment".',
      ],
      payTo: 'Send the e-Transfer to',
      payMessage: 'Write this booking number in the message',
      payHow: 'To pay: open your banking app or website, choose Interac e-Transfer, and send the exact amount to the email above with your booking number in the message.',
      payAfter: 'Your time is held while we wait for your deposit, and may be released if it does not arrive. Use "Manage existing appointment" to see these details again, and the studio address once your deposit is received.',
      timeHeld: 'Your Time Is Held!',
      awaitingDeposit: 'AWAITING DEPOSIT',
      depositToSend: 'Deposit to send:',
      addressAfterDeposit: 'Shown under "Manage existing appointment" once your deposit is received.',
      titleReschedule: 'Reschedule Your Appointment',
      descReschedule: 'Pick a new date and time. Your deposit moves with you.',
      confirmReschedule: 'CONFIRM NEW TIME',
      cancelReschedule: 'Keep my current time',
      noticeBadge: 'BOOKINGS REQUIRE MINIMUM 48H ADVANCE NOTICE',
      serviceType: 'SELECT SERVICE TYPE',
      addWispy: 'Add Wispy Set',
      processing: 'PROCESSING...',
      manageLink: 'Manage existing appointment',
      pickDate: 'Pick a date to see the available times.',
      noTimes: 'No times left on this day. Please pick another date.',
      alertDate: 'Please select a date and time.',
      alertService: 'Please select a service type.',
      invalidDate: 'That date is not available. Please pick another one.',
      loading: 'Loading available times...',
      address: 'STUDIO ADDRESS',
      addressLater: 'Nash will send you the exact address before your appointment.',
      saveVoucher: 'Please take a screenshot of it or add it to your calendar.',
    },

    // ── CLIENT REVIEWS ───────────────────────────────────────────────────────
    reviews: {
      badge: 'Client Diaries',
      title: 'NashGlam Client Reviews',
      subtitle:
        'Read candid reviews from our beautiful community, or leave your own to share your custom style experience.',
      leaveReview: 'Leave a Review',
      leaveReviewDesc: 'Your feedback helps us maintain our beauty & luxury service standards.',
      nameLabel: 'Your Full Name',
      namePlaceholder: 'e.g. Charlotte Rose',
      starLabel: 'Star Rating',
      of5: 'of 5',
      serviceLabel: 'Lash Service / Product',
      reviewLabel: 'Your Review',
      reviewPlaceholder:
        'Share details of your lash retention, lashes soft feel, and custom mapping results...',
      publish: 'SEND MY REVIEW',
      sending: 'SENDING...',
      empty: 'No reviews yet. Be the first to share your experience!',
      communityScore: 'COMMUNITY SCORE',
      ratingOf: '/ 5.0 rating',
      reviews: 'reviews',
      thankYou: 'Thank you, beautiful! Your review was received and will appear here once Nash approves it.',
      errorName: 'Please provide your name to register your review.',
      errorText: 'Please write a detailed review (at least 10 characters) about your experience.',
    },

    // ── FAQs ─────────────────────────────────────────────────────────────────
    // Seasonal themes: replaces the banner and the line above the title
    greetings: {
      normal: '',
      newyear: 'Happy New Year from NashGlam Lashes!',
      valentine: 'Happy Valentine\'s Day from NashGlam Lashes!',
      spring: 'Happy spring from NashGlam Lashes!',
      halloween: 'Happy Halloween from NashGlam Lashes!',
      christmas: 'Merry Christmas from NashGlam Lashes!',
    },

    faqs: {
      title: 'Lash Safety & Maintenance Guide',
      subtitle:
        'Everything you need to know about our hypoallergenic materials, retention pacing, and professional eyelash care hygiene.',
      tip: 'Tips: Use oil-free cosmetics. Brush lashes only when dry. Never pull extensions out manually.',
      items: [
        {
          question: 'How do I pay my deposit?',
          answer: 'Book your time on this website first. We then show you an email address and a booking number. In your banking app or website, send the deposit to that email by Interac e-Transfer, and write your booking number in the message. Once we receive it, your appointment is confirmed and you can see the studio address under "Manage existing appointment". The deposit comes off your total, and you pay the rest at the studio.',
        },
        {
          question: 'How should I prepare for my lash appointment?',
          answer:
            'Please arrive with completely clean eyes and clean skin—strictly no mascara, eyeliner, heavy facial oils, or lash curls. Avoid caffeine for 3-4 hours prior, as it can cause natural micro-fluttering of your eyelids during the precise application. If you wear contact lenses, we highly recommend bringing your storage case to remove them before under-eye gel pad application.',
        },
        {
          question: 'How do I wash my lash extensions, and are they waterproof?',
          answer:
            'Lash extensions are waterproof after our initial medical seal is dried using nano-misters, but proper luxury hygiene is paramount to prevent build-ups! Wash them daily after the first 24 hours using an oil-free Lash Foam Cleanser. Gently brush them through with a clean mascara wand only when they are 100% dry. Avoid heavy water pressure directly on your face during showers.',
        },
        {
          question: 'How long do extension sets last, and when should I get fills?',
          answer:
            'Your natural eyelashes shed organically at a rate of 2-5 lashes per day, mirroring standard body hair growth. Consequently, extensions typically last 4-6 weeks depending on retention care. We recommend scheduling Lash Fills every 2 to 3 weeks (with at least 40% of original extensions remaining) to clean, remove outgrown shafts, and fill new lash sprouts.',
        },
        {
          question: 'Will eyelash extensions damage my natural lash hair?',
          answer:
            'Absolutely not when applied by our certified advanced lash technicians. We strictly map custom diameters and lengths that match your natural follicle holding capacity. Our hand-fanned silk fibers are featherlight and applied using surgical-grade, low-fume medical-grade adhesive—leaving your underlying lash roots perfectly healthy and safe.',
        },
      ],
    },

    // ── FOOTER ───────────────────────────────────────────────────────────────
    services: {
      badge: 'Services & Prices',
      title: 'Find Your Look',
      subtitle: 'Full sets and refills, mapped to your eye shape. Add a Wispy finish to any set for $5.',
      from: 'Full set',
      refills: 'REFILLS',
      book: 'BOOK THIS SET',
      options: { full: 'Full Set', refill_1w: '1 week', refill_2w: '2 weeks', refill_3w: '3 weeks', refill_4w: '4 weeks' },
      optionLabels: { full: 'Full Set', refill_1w: '1 Week Refill', refill_2w: '2 Weeks Refill', refill_3w: '3 Weeks Refill', refill_4w: '4 Weeks Refill' },
      items: {
        lash_classic: { name: 'Classic', description: 'One extension on each natural lash. Subtle length and definition, like your best mascara day.' },
        lash_hybrid: { name: 'Hybrid', description: 'A mix of classic lashes and light volume fans for soft, wispy texture.' },
        lash_wetset: { name: 'Wet Set', description: 'Closed fans styled into glossy, defined spikes for a fresh-out-of-the-water look.' },
        lash_volume: { name: 'Volume', description: 'Handmade 3D to 5D fans for a full, dense and fluffy finish.' },
      },
    },

    gallery: {
      badge: 'Our Work',
      title: 'Real Clients, Real Lashes',
      subtitle: 'A look at recent sets from the studio.',
      alt: 'Client wearing NashGlam lash extensions',
      more: 'See more on Instagram',
    },

    manage: {
      title: 'Manage Appointment',
      subtitle: 'Find your upcoming booking',
      back: 'Back to booking',
      email: 'Email',
      emailPlaceholder: 'The email used to book',
      phone: 'Phone number',
      phonePlaceholder: 'The phone number used to book',
      find: 'Find appointment',
      searching: 'Searching...',
      none: 'No upcoming appointment found with that email and phone number.',
      yours: 'Your appointments',
      reschedule: 'Reschedule',
      cancel: 'Cancel',
      cancelling: 'Cancelling...',
      cancelled: 'Your appointment is cancelled.',
      confirmCancel: 'Are you sure you want to cancel? Your deposit is non-refundable.',
      under24: 'Under 24 hrs',
      under24Note: 'Appointments within 24 hours cannot be rescheduled. If you cancel now, your deposit will be forfeited as per our policy.',
    },

    policies: {
      title: 'Policies',
      bookingTitle: 'Booking policy',
      booking: [
        'Bookings are made at least 48 hours in advance.',
        'A non-refundable Interac e-Transfer deposit confirms your appointment and is deducted from your total. Times without a deposit may be released.',
        'You can move your appointment online up to 24 hours before it starts, and your deposit moves with it.',
        'If you cancel, do not show up, or ask to move with less than 24 hours notice, the deposit is forfeited.',
      ],
      privacyTitle: 'Privacy',
      privacy: [
        'When you book, we collect your name, email, phone number and any notes you add (such as allergies). We use them only to manage your appointment and provide your service safely.',
        'Deposits are sent by Interac e-Transfer through your own bank. This website never asks for card or bank details.',
        'Bookings are stored with Google Firebase and the website is hosted by Vercel, so your information may be stored outside Quebec. We do not sell your information.',
        'If you leave a review, the name you enter and your review are shown publicly once approved.',
        'To see, correct or delete your information, send us a message on Instagram at @nashglam.lashes.',
      ],
    },

    errors: {
      network: 'Connection problem. Please check your internet and try again.',
      server_error: 'Something went wrong. Please try again in a moment.',
      not_configured: 'Online booking is temporarily unavailable. Please message us on Instagram @nashglam.lashes.',
      invalid_contact: 'Please check your name, email and phone number.',
      invalid_service: 'Please select a service type.',
      invalid_review: 'Please check your review and try again.',
      slot_unavailable: 'Sorry, that time is no longer available. Please pick another one.',
      too_many_unpaid: 'Please send the deposit for your other bookings first, or message us on Instagram @nashglam.lashes.',
      too_late: 'Appointments within 24 hours cannot be rescheduled.',
      not_found: 'We could not find that appointment.',
    },

    footer: {
      tagline:
        'Dedicated exclusively to custom-designed eyelash aesthetics. Handcrafted fiber fans with professional isolation guarantees.',
      studioLocation: 'STUDIO LOCATION',
      locationText: 'Private Home Studio',
      locationCity: 'Terrebonne, QC, Canada',
      hours: 'OPERATING HOURS',
      closed: 'Closed',
      contact: 'Message us on Instagram',
      safety: 'SAFETY ACCREDITATION',
      cert1: 'NEESA Certified Stylists',
      cert2: 'Formaldehyde-Free Bonding',
      cert3: 'Sanitized Precision Tools',
      copyright: (year: number) =>
        `© ${year} NashGlam Lashes. All rights reserved. Elegant web design crafted for beauty excellence.`,
    },
  },

  // ════════════════════════════════════════════════════════════════════════════
  // FRENCH TRANSLATIONS
  // ════════════════════════════════════════════════════════════════════════════
  fr: {
    header: {
      brand: 'NASHGLAM',
      brandAccent: 'LASHES',
      navWelcome: 'ACCUEIL',
      navShop: 'SOINS',
      navServices: 'SERVICES',
      navGallery: 'GALERIE',
      navReviews: 'AVIS',
      menu: 'Menu',
      navReserve: 'RÉSERVER',
      bookNow: 'RÉSERVER',
      marquee1: 'GRANDE OUVERTURE : Le studio NashGlam est maintenant basé à Terrebonne!',
      marquee2: 'Extensions de cils faites avec soin, depuis un studio privé à Terrebonne!',
      toggleLight: 'Passer au mode clair',
      toggleDark: 'Passer au mode sombre',
    },

    hero: {
      tag: 'Studio Privé de Cils à Terrebonne',
      title: 'Élégance',
      titleAccent: 'Artisanale',
      subtitle: 'Extensions de cils personnalisées, faites avec soin.',
      ctaPrimary: 'CRÉEZ VOTRE LOOK',
      ctaSecondary: 'SERVICES ET PRIX',
      scrollLabel: 'Défiler pour découvrir',
    },

    catalog: {
      badge: 'Essentiels Hygiène',
      title: 'Kit Nettoyant NashGlam',
      subtitle:
        'Maintenez une rétention professionnelle après vos rendez-vous. Notre solution nettoyante sans huile préserve les liens fibreux et garde vos cils gonflés et propres.',
      inStudio: 'En vente au studio',
      inStudioNote: 'Ajoutez-le à votre rendez-vous lors de votre visite',
      bestSeller: '★ BEST-SELLER',
      formula: 'Formule Douce pH 5.5',
      retentionMaximizer: 'MAXIMISEUR DE RÉTENTION',
      productName: 'Forfait Nettoyage Cils',
      description:
        'Formulé expertement pour éliminer les résidus de maquillage, les huiles et les impuretés, tout en prolongeant la rétention des extensions jusqu\'à 4+ semaines.',
      inclusionsLabel: 'CONTENU DU FORFAIT :',
      benefits: [
        'Mousse nettoyante purifiante (flacon moussant 60ml)',
        'Brosse antimicrobienne ultra-douce personnalisée',
        'Deux spoulies pour extensions longue durée',
        'Pochette de voyage protectrice élégante',
      ],
    },

    booking: {
      badge: 'Conciergerie de Réservation',
      titleForm: 'Réservez Votre Thérapie Cils',
      titleDeposit: 'Sécurisez votre Dépôt',
      descForm:
        'Chaque session comprend une consultation diagnostic personnalisée, des coussinets gel collagène relaxants, une cartographie micro-éventail et des soins de sécurité optimaux.',
      descDeposit: (amount: string) =>
        `Pour réserver votre rendez-vous avec Nash, un dépôt non remboursable de ${amount} est requis.`,
      step1: '1. SÉLECTIONNEZ LE TRAITEMENT',
      step2: '2. CHOISISSEZ LA DATE',
      step3: '3. CHOISISSEZ L\'HEURE',
      step4: '4. INFORMATIONS CLIENT',
      confirm: 'Confirmer',
      editDetails: '← Modifier les informations',
      namePlaceholder: 'Votre nom complet *',
      emailPlaceholder: 'Adresse courriel *',
      phonePlaceholder: 'Numéro de téléphone *',
      notesPlaceholder:
        'Notes de consultation, allergies, détails de cartographie (optionnel)...',
      months: ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'],
      monthsShort: ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'],
      weekdays: ['Dim','Lun','Mar','Mer','Jeu','Ven','Sam'],
      reservationSummary: '★ RÉSUMÉ DE LA RÉSERVATION ★',
      lashLook: 'TRAITEMENT CILS',
      dateTime: 'DATE & HEURE',
      masterStylist: 'STYLISTE PRINCIPALE',
      leadStylist: 'Styliste Principale & Propriétaire',
      depositPolicy: '★ POLITIQUE DE DÉPÔT ★',
      depositText: (amount: string) =>
        `Un <strong>dépôt de ${amount}</strong> est requis pour confirmer votre rendez-vous. Ce dépôt est <strong>non remboursable mais transférable à un rendez-vous reprogrammé avec 24 heures de préavis</strong>. Si vous reprogrammez avant 24 heures, le ${amount} s'applique à votre nouveau créneau. En cas d'annulation ou de reprogrammation tardive, le dépôt ne sera pas remboursé.`,
      pleaseRead: 'VEUILLEZ LIRE avant de continuer!',
      securedDeposit: 'Aucun paiement sur ce site',
      cashmere: 'Cils en soie cachemire sans formaldéhyde.',
      getBooked: 'Confirmez votre réservation!',
      alertSelectProduct: 'Veuillez sélectionner un style de cils en premier.',
      alertName: 'Veuillez entrer votre nom.',
      alertEmail: 'Veuillez entrer une adresse courriel valide.',
      alertPhone: 'Veuillez entrer vos coordonnées téléphoniques.',
      alertContactDetails: 'Veuillez fournir votre nom, courriel et téléphone pour sécuriser la réservation.',
      appointmentConfirmed: 'Rendez-vous Confirmé!',
      voucherEmailSent: 'Votre confirmation a été envoyée à',
      voucherRead: 'Lisez votre bon ci-dessous.',
      voucherHeader: 'BON DU STUDIO CILS',
      paidDeposit: 'DÉPÔT PAYÉ',
      treatmentArtist: 'TRAITEMENT & ARTISTE',
      stylist: 'Styliste :',
      scheduledDate: 'DATE PLANIFIÉE',
      arrivalTime: 'HEURE D\'ARRIVÉE',
      guestDetails: 'INFORMATIONS CLIENT',
      billingSummary: 'RÉSUMÉ DE FACTURATION',
      treatmentPrice: 'Prix du traitement :',
      depositPaid: 'Dépôt sécurisé/payé :',
      remainingDue: 'Solde restant au salon :',
      depositNote: '* Politique : Le dépôt est non remboursable mais transférable à un rendez-vous reprogrammé avec 24 heures de préavis.',
      addToCalendar: 'AJOUTER AU CALENDRIER (.ICS)',
      bookAnother: 'Réserver un autre créneau ou service',
      mins: 'min',
      payTitle: (amount: string) => `Envoyez votre dépôt de ${amount} par virement Interac`,
      paySteps: [
        'Appuyez sur le bouton ci-dessous. Votre créneau est réservé tout de suite.',
        'Nous vous indiquons le courriel pour le virement et votre numéro de réservation.',
        'Dans l\'application ou le site de votre banque, choisissez Virement Interac et envoyez le dépôt à ce courriel.',
        'Inscrivez votre numéro de réservation dans le message, pour que nous sachions que le dépôt vient de vous.',
        'Dès que nous le recevons, votre rendez-vous est confirmé et l\'adresse du studio apparaît sous « Gérer un rendez-vous existant ».',
      ],
      payTo: 'Envoyez le virement à',
      payMessage: 'Inscrivez ce numéro de réservation dans le message',
      payHow: 'Pour payer : ouvrez l\'application ou le site de votre banque, choisissez Virement Interac et envoyez le montant exact au courriel ci-dessus, avec votre numéro de réservation dans le message.',
      payAfter: 'Votre créneau est réservé en attendant votre dépôt et pourrait être libéré si nous ne le recevons pas. Utilisez « Gérer un rendez-vous existant » pour revoir ces détails, et l\'adresse du studio une fois le dépôt reçu.',
      timeHeld: 'Votre créneau est réservé!',
      awaitingDeposit: 'DÉPÔT EN ATTENTE',
      depositToSend: 'Dépôt à envoyer :',
      addressAfterDeposit: 'Affichée sous « Gérer un rendez-vous existant » une fois votre dépôt reçu.',
      titleReschedule: 'Déplacez votre rendez-vous',
      descReschedule: 'Choisissez une nouvelle date et heure. Votre dépôt est conservé.',
      confirmReschedule: 'CONFIRMER LE NOUVEAU CRÉNEAU',
      cancelReschedule: 'Garder mon créneau actuel',
      noticeBadge: 'RÉSERVATIONS REQUISES MINIMUM 48H À L\'AVANCE',
      serviceType: 'SÉLECTIONNEZ LE TYPE DE SERVICE',
      addWispy: 'Ajouter Wispy Set',
      processing: 'TRAITEMENT EN COURS...',
      manageLink: 'Gérer un rendez-vous existant',
      pickDate: 'Choisissez une date pour voir les heures disponibles.',
      noTimes: 'Aucune heure disponible ce jour-là. Veuillez choisir une autre date.',
      alertDate: 'Veuillez sélectionner une date et une heure.',
      alertService: 'Veuillez sélectionner un type de service.',
      invalidDate: 'Cette date n\'est pas disponible. Veuillez en choisir une autre.',
      loading: 'Chargement des heures disponibles...',
      address: 'ADRESSE DU STUDIO',
      addressLater: 'Nash vous enverra l\'adresse exacte avant votre rendez-vous.',
      saveVoucher: 'Faites une capture d\'écran ou ajoutez-le à votre calendrier.',
    },

    reviews: {
      badge: 'Journaux Clients',
      title: 'Avis Clients NashGlam',
      subtitle:
        'Lisez des avis sincères de notre belle communauté, ou laissez le vôtre pour partager votre expérience.',
      leaveReview: 'Laisser un Avis',
      leaveReviewDesc: 'Vos commentaires nous aident à maintenir nos standards de beauté et de luxe.',
      nameLabel: 'Votre Nom Complet',
      namePlaceholder: 'ex. Charlotte Rose',
      starLabel: 'Évaluation par étoiles',
      of5: 'sur 5',
      serviceLabel: 'Service / Produit',
      reviewLabel: 'Votre Avis',
      reviewPlaceholder:
        'Partagez les détails sur la rétention, la douceur des cils et les résultats de cartographie...',
      publish: 'ENVOYER MON AVIS',
      sending: 'ENVOI...',
      empty: 'Aucun avis pour l\'instant. Soyez la première à partager votre expérience!',
      communityScore: 'SCORE COMMUNAUTAIRE',
      ratingOf: '/ 5.0',
      reviews: 'avis',
      thankYou: 'Merci, belle! Votre avis a été reçu et apparaîtra ici dès que Nash l\'aura approuvé.',
      errorName: 'Veuillez fournir votre nom pour soumettre votre avis.',
      errorText: 'Veuillez rédiger un avis détaillé (au moins 10 caractères) sur votre expérience.',
    },

    // Seasonal themes: replaces the banner and the line above the title
    greetings: {
      normal: '',
      newyear: 'NashGlam Lashes vous souhaite une bonne année!',
      valentine: 'NashGlam Lashes vous souhaite une joyeuse Saint-Valentin!',
      spring: 'NashGlam Lashes vous souhaite un beau printemps!',
      halloween: 'NashGlam Lashes vous souhaite une joyeuse Halloween!',
      christmas: 'NashGlam Lashes vous souhaite un joyeux Noël!',
    },

    faqs: {
      title: 'Guide de Sécurité & Entretien des Cils',
      subtitle:
        'Tout ce que vous devez savoir sur nos matériaux hypoallergéniques, le rythme de rétention et l\'hygiène professionnelle.',
      tip: 'Conseils : Utilisez des cosmétiques sans huile. Brossez les cils uniquement lorsqu\'ils sont secs. Ne tirez jamais sur les extensions manuellement.',
      items: [
        {
          question: 'Comment payer mon dépôt?',
          answer: 'Réservez d\'abord votre créneau sur ce site. Nous vous indiquons ensuite un courriel et un numéro de réservation. Dans l\'application ou le site de votre banque, envoyez le dépôt à ce courriel par virement Interac et inscrivez votre numéro de réservation dans le message. Dès que nous le recevons, votre rendez-vous est confirmé et l\'adresse du studio apparaît sous « Gérer un rendez-vous existant ». Le dépôt est déduit de votre total, et vous payez le reste au studio.',
        },
        {
          question: 'Comment me préparer pour mon rendez-vous cils?',
          answer:
            'Veuillez arriver avec les yeux et la peau complètement propres — aucun mascara, eye-liner, huile faciale lourde ou recourbe-cils. Évitez la caféine pendant 3-4 heures avant, car elle peut provoquer de micro-flottements des paupières durant l\'application précise. Si vous portez des lentilles de contact, nous recommandons fortement d\'apporter votre étui pour les retirer avant l\'application des coussinets gel sous les yeux.',
        },
        {
          question: 'Comment laver mes extensions et sont-elles imperméables?',
          answer:
            'Les extensions sont imperméables après que notre scellant médical initial soit séché avec des nano-misters, mais une hygiène luxueuse adéquate est primordiale pour prévenir les accumulations! Lavez-les quotidiennement après les premières 24 heures avec un nettoyant moussant sans huile. Brossez-les délicatement avec une brosse mascara propre uniquement lorsqu\'elles sont 100% sèches. Évitez la pression d\'eau forte directement sur le visage sous la douche.',
        },
        {
          question: 'Combien de temps durent les extensions et quand faire des retouches?',
          answer:
            'Vos cils naturels tombent organiquement à un rythme de 2-5 cils par jour, reflétant la croissance normale des poils. Par conséquent, les extensions durent généralement 4-6 semaines selon les soins de rétention. Nous recommandons de planifier des retouches toutes les 2 à 3 semaines (avec au moins 40% des extensions d\'origine restantes) pour nettoyer, retirer les tiges trop longues et remplir les nouvelles pousses.',
        },
        {
          question: 'Les extensions endommagent-elles mes cils naturels?',
          answer:
            'Absolument pas lorsqu\'elles sont appliquées par nos techniciennes avancées certifiées. Nous cartographions rigoureusement des diamètres et longueurs personnalisés correspondant à la capacité naturelle de vos follicules. Nos fibres de soie éventail sont légères comme une plume et appliquées avec une colle médicale de qualité chirurgicale à faibles émanations — laissant vos racines de cils sous-jacentes parfaitement saines et sûres.',
        },
      ],
    },

    services: {
      badge: 'Services et Prix',
      title: 'Trouvez Votre Look',
      subtitle: 'Poses complètes et retouches, adaptées à la forme de vos yeux. Ajoutez un fini Wispy à toute pose pour 5 $.',
      from: 'Pose complète',
      refills: 'RETOUCHES',
      book: 'RÉSERVER CETTE POSE',
      options: { full: 'Pose complète', refill_1w: '1 semaine', refill_2w: '2 semaines', refill_3w: '3 semaines', refill_4w: '4 semaines' },
      optionLabels: { full: 'Pose complète', refill_1w: 'Retouche 1 semaine', refill_2w: 'Retouche 2 semaines', refill_3w: 'Retouche 3 semaines', refill_4w: 'Retouche 4 semaines' },
      items: {
        lash_classic: { name: 'Classique', description: 'Une extension par cil naturel. Longueur et définition subtiles, comme votre plus beau mascara.' },
        lash_hybrid: { name: 'Hybride', description: 'Un mélange de cils classiques et d\'éventails légers pour une texture douce et aérienne.' },
        lash_wetset: { name: 'Wet Set', description: 'Des éventails fermés en pointes brillantes et définies, effet « sortie de l\'eau ».' },
        lash_volume: { name: 'Volume', description: 'Des éventails 3D à 5D faits à la main pour un fini plein, dense et duveteux.' },
      },
    },

    gallery: {
      badge: 'Nos Réalisations',
      title: 'De Vraies Clientes, de Vrais Cils',
      subtitle: 'Un aperçu des poses récentes du studio.',
      alt: 'Cliente portant des extensions de cils NashGlam',
      more: 'Voir plus sur Instagram',
    },

    manage: {
      title: 'Gérer mon rendez-vous',
      subtitle: 'Trouvez votre réservation à venir',
      back: 'Retour à la réservation',
      email: 'Courriel',
      emailPlaceholder: 'Le courriel utilisé pour réserver',
      phone: 'Numéro de téléphone',
      phonePlaceholder: 'Le numéro utilisé pour réserver',
      find: 'Trouver mon rendez-vous',
      searching: 'Recherche...',
      none: 'Aucun rendez-vous à venir trouvé avec ce courriel et ce numéro.',
      yours: 'Vos rendez-vous',
      reschedule: 'Déplacer',
      cancel: 'Annuler',
      cancelling: 'Annulation...',
      cancelled: 'Votre rendez-vous est annulé.',
      confirmCancel: 'Voulez-vous vraiment annuler? Votre dépôt est non remboursable.',
      under24: 'Moins de 24 h',
      under24Note: 'Un rendez-vous dans moins de 24 heures ne peut pas être déplacé. Si vous annulez maintenant, votre dépôt sera perdu selon notre politique.',
    },

    policies: {
      title: 'Politiques',
      bookingTitle: 'Politique de réservation',
      booking: [
        'Les réservations se font au moins 48 heures à l\'avance.',
        'Un dépôt non remboursable par virement Interac confirme votre rendez-vous et est déduit de votre total. Un créneau sans dépôt peut être libéré.',
        'Vous pouvez déplacer votre rendez-vous en ligne jusqu\'à 24 heures avant, et votre dépôt est conservé.',
        'En cas d\'annulation, d\'absence ou de demande de changement à moins de 24 heures, le dépôt est perdu.',
      ],
      privacyTitle: 'Confidentialité',
      privacy: [
        'Lors d\'une réservation, nous recueillons votre nom, courriel, numéro de téléphone et vos notes (comme vos allergies). Nous les utilisons uniquement pour gérer votre rendez-vous et offrir votre service en toute sécurité.',
        'Les dépôts sont envoyés par virement Interac depuis votre propre banque. Ce site ne demande jamais de renseignements bancaires ou de carte.',
        'Les réservations sont conservées chez Google Firebase et le site est hébergé par Vercel; vos renseignements peuvent donc être conservés hors du Québec. Nous ne vendons pas vos renseignements.',
        'Si vous laissez un avis, le nom saisi et votre avis sont affichés publiquement une fois approuvés.',
        'Pour consulter, corriger ou supprimer vos renseignements, écrivez-nous sur Instagram à @nashglam.lashes.',
      ],
    },

    errors: {
      network: 'Problème de connexion. Vérifiez votre accès internet et réessayez.',
      server_error: 'Une erreur est survenue. Veuillez réessayer dans un instant.',
      not_configured: 'La réservation en ligne est temporairement indisponible. Écrivez-nous sur Instagram @nashglam.lashes.',
      invalid_contact: 'Veuillez vérifier votre nom, courriel et numéro de téléphone.',
      invalid_service: 'Veuillez sélectionner un type de service.',
      invalid_review: 'Veuillez vérifier votre avis et réessayer.',
      slot_unavailable: 'Désolé, ce créneau n\'est plus disponible. Veuillez en choisir un autre.',
      too_many_unpaid: 'Veuillez d\'abord envoyer le dépôt de vos autres réservations, ou écrivez-nous sur Instagram @nashglam.lashes.',
      too_late: 'Un rendez-vous dans moins de 24 heures ne peut pas être déplacé.',
      not_found: 'Ce rendez-vous est introuvable.',
    },

    footer: {
      tagline:
        'Dédié exclusivement à l\'esthétique des cils sur mesure. Éventails fibreux artisanaux avec garanties d\'isolation professionnelle.',
      studioLocation: 'EMPLACEMENT DU STUDIO',
      locationText: 'Studio Privé à Domicile',
      locationCity: 'Terrebonne, QC, Canada',
      hours: 'HEURES D\'OUVERTURE',
      closed: 'Fermé',
      contact: 'Écrivez-nous sur Instagram',
      safety: 'ACCRÉDITATIONS SÉCURITÉ',
      cert1: 'Stylistes Certifiées NEESA',
      cert2: 'Collage Sans Formaldéhyde',
      cert3: 'Outils de Précision Stérilisés',
      copyright: (year: number) =>
        `© ${year} NashGlam Lashes. Tous droits réservés. Design web élégant conçu pour l'excellence beauté.`,
    },
  },
};

export type Translations = typeof translations.en;
