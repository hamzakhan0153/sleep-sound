// /* *
//  * Alexa Skill Template - Audio Player with Premium Subscriptions
//  * 
//  * This template provides a foundation for creating Alexa skills with:
//  * - Audio playback functionality
//  * - Premium subscription support (ISP - In-Skill Purchases)
//  * - Standard Alexa intents (Help, Stop, Cancel, etc.)
//  * - Loop mode support
//  * - Comprehensive error handling and logging
//  * 
//  * To customize this template:
//  * 1. Update the CONFIG object with your skill's details
//  * 2. Modify the MESSAGES object with your skill's responses
//  * 3. Add custom intents to the CUSTOM_HANDLERS section
//  * 4. Update the skill builder at the bottom if adding new handlers
//  * */

const Alexa = require('ask-sdk-core');
const persistenceAdapter = require('ask-sdk-dynamodb-persistence-adapter');


// ==================== CONFIGURATION SECTION ====================
// Update these values for your specific skill

let looping = true

const CONFIG = {
    // Skill Information
    skill: {
        name: process.env.SKILL_NAME, // e.g., "Ocean Sounds", "White Noise", etc.
        version: "1.0.0",
        imageUrl: process.env.LARGE_IMAGE_URL, // 512x512 image for audio player
    },
    
    // Audio URLs
    audio: {
        free: process.env.SOUND_URL, // URL for free tier audio
        premium: process.env.PREMIUM_SOUND_URL, // URL for premium tier audio
        // Add more audio tracks if needed:
        // tracks: {
        //     ocean: { free: "...", premium: "..." },
        //     rain: { free: "...", premium: "..." }
        // }
    },
    
    // Feature Flags
    features: {
        usePremiumSubscriptions: true, // Set to false if not using ISP
        supportLooping: true, // Set to false to disable loop functionality
        multipleAudioTracks: false, // Set to true if you have multiple audio options
        savePlaybackPosition: true, // Set to false to always start from beginning
    },
    
    // Premium Features Description (used in upsell message)
    premiumFeatures_US: [
        "upgraded sound quality",
        "extended tracks for improved looping",
        "no interruptions"
    ],

    premiumFeatures_FR: [
        "qualité sonore améliorée",
        "pistes plus longues avec boucle",
        "aucune interruption publicitaire"
    ],

    premiumFeatures_DE: [
        "verbesserte Klangqualität",
        "verlängerte Titel für nahtlose Wiedergabe",
        "keine Unterbrechungen"
    ],

    premiumFeatures_IT: [
        "qualità audio migliorata",
        "verlängerte Titel für nahtlose Wiedergabe",
        "keine Unterbrechungen"
    ],

    premiumFeatures_JP: [
        "高音質",
        "長時間再生対応トラック",
        "中断なし"
    ],

    premiumFeatures_ES: [
        "calidad de sonido mejorada",
        "pistas más largas para reproducción continua",
        "sin interrupciones "
    ]
};

// ==================== MESSAGES SECTION ====================
// Customize all user-facing messages here



const MESSAGES_BY_LOCALE = {
    'en-US': {
      welcome: `Welcome to ${CONFIG.skill.name}! Would you like me to start playing?`,
      upsell: `${CONFIG.skill.name} Pro includes ${CONFIG.premiumFeatures_US.join(', ')}. New subscribers can try it for free. Are you interested?`,
      premiumWelcome: `Thank you for subscribing to ${CONFIG.skill.name} Pro! Enjoy your enhanced experience.`,
      help: `${CONFIG.skill.name} helps you relax and focus with soothing sounds. You can say 'play', 'pause', 'resume', or 'stop'.`,
      loopOn: "Loop mode is now on. The audio will replay continuously.",
      loopOff: "Loop mode is now off. The audio will stop after playing once.",
      goodbye: `Thanks for using ${CONFIG.skill.name}. Goodbye!`,
      error: "Sorry, something went wrong. Please try again.",
      fallback: "I didn't understand that command. You can say 'help' for available options.",
      ispError: "There was an error accessing premium content. Please try again later.",
      audioError: "I'm having trouble playing the audio. Please try again.",
    },
  
    'fr-FR': {
      welcome: `Bienvenue dans ${CONFIG.skill.name} ! Voulez-vous que je commence la lecture ?`,
      upsell: `${CONFIG.skill.name} Pro comprend ${CONFIG.premiumFeatures_FR.join(', ')}. Nouveaux abonnés, essayez gratuitement. Ça vous intéresse ?`,
      premiumWelcome: `Merci pour votre abonnement à ${CONFIG.skill.name} Pro ! Profitez de votre expérience améliorée.`,
      help: `${CONFIG.skill.name} vous aide à vous détendre avec des sons apaisants. Dites simplement "jouer", "pause", ou "arrêter".`,
      loopOn: "Le mode boucle est activé. L'audio sera lu en continu.",
      loopOff: "Le mode boucle est désactivé. L'audio s'arrêtera après une lecture.",
      goodbye: `Merci d'avoir utilisé ${CONFIG.skill.name}. Au revoir !`,
      error: "Désolé, une erreur s'est produite. Veuillez réessayer.",
      fallback: "Je n'ai pas compris. Dites 'aide' pour voir ce que vous pouvez dire.",
      ispError: "Erreur d’accès au contenu premium. Veuillez réessayer plus tard.",
      audioError: "Je rencontre des difficultés pour lire l’audio. Veuillez réessayer.",
    },

    'fr-CA': {
      welcome: `Bienvenue dans ${CONFIG.skill.name} ! Voulez-vous que je commence la lecture ?`,
      upsell: `${CONFIG.skill.name} Pro comprend ${CONFIG.premiumFeatures_FR.join(', ')}. Nouveaux abonnés, essayez gratuitement. Ça vous intéresse ?`,
      premiumWelcome: `Merci pour votre abonnement à ${CONFIG.skill.name} Pro ! Profitez de votre expérience améliorée.`,
      help: `${CONFIG.skill.name} vous aide à vous détendre avec des sons apaisants. Dites simplement "jouer", "pause", ou "arrêter".`,
      loopOn: "Le mode boucle est activé. L'audio sera lu en continu.",
      loopOff: "Le mode boucle est désactivé. L'audio s'arrêtera après une lecture.",
      goodbye: `Merci d'avoir utilisé ${CONFIG.skill.name}. Au revoir !`,
      error: "Désolé, une erreur s'est produite. Veuillez réessayer.",
      fallback: "Je n'ai pas compris. Dites 'aide' pour voir ce que vous pouvez dire.",
      ispError: "Erreur d’accès au contenu premium. Veuillez réessayer plus tard.",
      audioError: "Je rencontre des difficultés pour lire l’audio. Veuillez réessayer.",
    },

    'de-DE': {
  welcome: `Willkommen bei ${CONFIG.skill.name}! Möchtest du, dass ich die Wiedergabe starte?`,
  upsell: `${CONFIG.skill.name} Pro bietet ${CONFIG.premiumFeatures_DE.join(', ')}. Du kannst es kostenlos testen. Interessiert?`,
  premiumWelcome: `Danke für dein ${CONFIG.skill.name} Pro-Abo! Viel Spaß mit den erweiterten Funktionen.`,
  help: `${CONFIG.skill.name} spielt beruhigende Klänge zur Entspannung. Du kannst „abspielen“, „pausieren“, „fortsetzen“ oder „stoppen“ sagen.`,
  loopOn: "Der Loop-Modus ist jetzt aktiviert. Die Wiedergabe wird wiederholt.",
  loopOff: "Der Loop-Modus ist deaktiviert. Die Wiedergabe stoppt nach einem Durchgang.",
  goodbye: `Danke, dass du ${CONFIG.skill.name} verwendet hast. Auf Wiederhören!`,
  error: "Es ist ein Fehler aufgetreten. Bitte versuche es erneut.",
  fallback: "Ich habe das nicht verstanden. Sage „Hilfe“, um Unterstützung zu erhalten.",
  ispError: "Ein Fehler ist beim Zugriff auf Premium-Inhalte aufgetreten. Bitte später erneut versuchen.",
  audioError: "Beim Abspielen der Audio-Datei ist ein Fehler aufgetreten.",
},
  'it-IT': {
  welcome: `Benvenuto in ${CONFIG.skill.name}! Vuoi che inizi a riprodurre l’audio?`,
  upsell: `${CONFIG.skill.name} Pro include ${CONFIG.premiumFeatures_IT.join(', ')}. Provalo gratis! Ti interessa?`,
  premiumWelcome: `Grazie per esserti abbonato a ${CONFIG.skill.name} Pro! Goditi l’esperienza migliorata.`,
  help: `${CONFIG.skill.name} ti aiuta a rilassarti con suoni piacevoli. Puoi dire "riproduci", "pausa", "riprendi" o "stop".`,
  loopOn: "La modalità ripetizione è attiva. L’audio verrà riprodotto continuamente.",
  loopOff: "La modalità ripetizione è disattivata. L’audio si fermerà dopo una riproduzione.",
  goodbye: `Grazie per aver usato ${CONFIG.skill.name}. A presto!`,
  error: "Si è verificato un errore. Per favore riprova.",
  fallback: "Non ho capito. Puoi dire “aiuto” per sapere cosa puoi fare.",
  ispError: "Errore durante l’accesso ai contenuti premium. Riprova più tardi.",
  audioError: "C'è stato un problema durante la riproduzione dell’audio.",
},
   'ja-JP': {
  welcome: `${CONFIG.skill.name}へようこそ！再生を開始しますか？`,
  upsell: `${CONFIG.skill.name} Proでは、${CONFIG.premiumFeatures_JP.join('、')}などが利用できます。今すぐ無料で試してみませんか？`,
  premiumWelcome: `${CONFIG.skill.name} Proにご登録いただきありがとうございます。プレミアム体験をお楽しみください。`,
  help: `${CONFIG.skill.name}は、リラックスできるサウンドを再生します。「再生」「一時停止」「再開」「停止」などと話しかけてください。`,
  loopOn: "ループモードをオンにしました。音声が繰り返し再生されます。",
  loopOff: "ループモードをオフにしました。音声は1回だけ再生されます。",
  goodbye: `${CONFIG.skill.name}をご利用いただきありがとうございました。さようなら。`,
  error: "問題が発生しました。もう一度お試しください。",
  fallback: "すみません、よくわかりませんでした。「ヘルプ」と言ってみてください。",
  ispError: "プレミアムコンテンツにアクセスできませんでした。後でもう一度お試しください。",
  audioError: "音声の再生中に問題が発生しました。もう一度お試しください。",
},
  'es-ES': {
  welcome: `Bienvenido a ${CONFIG.skill.name}. ¿Quieres que empiece a reproducir sonidos?`,
  upsell: `${CONFIG.skill.name} Pro incluye ${CONFIG.premiumFeatures_ES.join(', ')}. Puedes probarlo gratis. ¿Te interesa?`,
  premiumWelcome: `Gracias por suscribirte a ${CONFIG.skill.name} Pro. ¡Disfruta de tu experiencia mejorada!`,
  help: `${CONFIG.skill.name} reproduce sonidos relajantes para ayudarte a concentrarte o dormir. Puedes decir "reproducir", "pausar", "reanudar" o "detener".`,
  loopOn: "Modo bucle activado. El sonido se repetirá continuamente.",
  loopOff: "Modo bucle desactivado. El sonido se detendrá después de una reproducción.",
  goodbye: `Gracias por usar ${CONFIG.skill.name}. ¡Hasta la próxima!`,
  error: "Ha ocurrido un error. Por favor, intenta nuevamente.",
  fallback: "No entendí eso. Puedes decir 'ayuda' para ver las opciones disponibles.",
  ispError: "Hubo un error al acceder al contenido premium. Por favor, inténtalo más tarde.",
  audioError: "Hubo un problema al reproducir el audio. Inténtalo nuevamente.",
},

'es-US': {
  welcome: `Bienvenido a ${CONFIG.skill.name}. ¿Quieres que empiece a reproducir sonidos?`,
  upsell: `${CONFIG.skill.name} Pro incluye ${CONFIG.premiumFeatures_ES.join(', ')}. Puedes probarlo gratis. ¿Te interesa?`,
  premiumWelcome: `Gracias por suscribirte a ${CONFIG.skill.name} Pro. ¡Disfruta de tu experiencia mejorada!`,
  help: `${CONFIG.skill.name} reproduce sonidos relajantes para ayudarte a concentrarte o dormir. Puedes decir "reproducir", "pausar", "reanudar" o "detener".`,
  loopOn: "Modo bucle activado. El sonido se repetirá continuamente.",
  loopOff: "Modo bucle desactivado. El sonido se detendrá después de una reproducción.",
  goodbye: `Gracias por usar ${CONFIG.skill.name}. ¡Hasta la próxima!`,
  error: "Ha ocurrido un error. Por favor, intenta nuevamente.",
  fallback: "No entendí eso. Puedes decir 'ayuda' para ver las opciones disponibles.",
  ispError: "Hubo un error al acceder al contenido premium. Por favor, inténtalo más tarde.",
  audioError: "Hubo un problema al reproducir el audio. Inténtalo nuevamente.",
},
 
  };
  

// ==================== UTILITY FUNCTIONS ====================
// Core utility functions - modify only if needed

const utils = {
    /**
     * Get ISP (In-Skill Purchase) status for the user
     */

    getMessage(handlerInput, key) {
        const locale = Alexa.getLocale(handlerInput.requestEnvelope);
        console.log("Locale:", locale);
        const fallbackLocale = 'en-US';
        const messages = MESSAGES_BY_LOCALE[locale] || MESSAGES_BY_LOCALE[fallbackLocale];
        return messages[key] || MESSAGES_BY_LOCALE[fallbackLocale][key];
    },

    async getISPStatus(handlerInput) {
        if (!CONFIG.features.usePremiumSubscriptions) {
            return { status: 'NOT_APPLICABLE', productId: null };
        }
        
        try {
            const locale = handlerInput.requestEnvelope.request.locale;
            const ms = handlerInput.serviceClientFactory.getMonetizationServiceClient();
            const response = await ms.getInSkillProducts(locale);
            
            if (!response.inSkillProducts || response.inSkillProducts.length === 0) {
                console.warn("No in-skill products found");
                return { status: 'NOT_ENTITLED', productId: null };
            }
            
            const product = response.inSkillProducts[0];
            return {
                status: product.entitled === 'ENTITLED' ? 'ENTITLED' : 'NOT_ENTITLED',
                productId: product.productId
            };
        } catch (error) {
            console.error("Error fetching ISP status:", error);
            return { status: 'NOT_ENTITLED', productId: null };
        }
    },

    /**
     * Generate audio metadata with dynamic subtitle
     */
    async getAudioMetadata(handlerInput, customTitle = null) {
        // Customize this array with your own subtitle options
        const subtitleOptions = ["Relaxing Sounds", "Sleep Better", "Focus Mode", "Meditation Time"];
        const randomSubtitle = subtitleOptions[Math.floor(Math.random() * subtitleOptions.length)];
        
        const { status } = await utils.getISPStatus(handlerInput);
        const isPremium = status === 'ENTITLED';
        
        return {
            title: customTitle || (isPremium ? `${CONFIG.skill.name} Pro` : CONFIG.skill.name),
            subtitle: randomSubtitle,
            art: {
                sources: [{ url: CONFIG.skill.imageUrl }]
            },
            backgroundImage: {
                sources: [{ url: CONFIG.skill.imageUrl }]
            }
        };
    },

    /**
     * Build audio player directive
     */
    async buildAudioDirective(handlerInput, offset = 0, trackId = 'default') {
        const { status } = await utils.getISPStatus(handlerInput);
        const isPremium = status === 'ENTITLED' || !CONFIG.features.usePremiumSubscriptions;
        
        // Get appropriate audio URL
        let audioUrl;
        if (CONFIG.features.multipleAudioTracks && CONFIG.audio.tracks) {
            const track = CONFIG.audio.tracks[trackId] || CONFIG.audio.tracks.default;
            audioUrl = isPremium ? track.premium : track.free;
        } else {
            audioUrl = isPremium ? CONFIG.audio.premium : CONFIG.audio.free;
        }
        
        const metadata = await utils.getAudioMetadata(handlerInput);
        
        return handlerInput.responseBuilder
            .withShouldEndSession(true)
            .addAudioPlayerPlayDirective(
                'REPLACE_ALL',
                audioUrl,
                `audio-${trackId}-${Date.now()}`,
                //'zac',
                offset,
                null,
                metadata
            );
    },

    async buildEnqueuedAudioDirective(handlerInput, previousToken, offset = 0, trackId = 'default') {
            const { status } = await utils.getISPStatus(handlerInput);
            const isPremium = status === 'ENTITLED' || !CONFIG.features.usePremiumSubscriptions;
        
            let audioUrl;
            if (CONFIG.features.multipleAudioTracks && CONFIG.audio.tracks) {
                const track = CONFIG.audio.tracks[trackId] || CONFIG.audio.tracks.default;
                audioUrl = isPremium ? track.premium : track.free;
            } else {
                audioUrl = isPremium ? CONFIG.audio.premium : CONFIG.audio.free;
            }
        
            const metadata = await utils.getAudioMetadata(handlerInput);
        
            const nextToken = `audio-${trackId}-${Date.now()}`
        
            return handlerInput.responseBuilder
                .withShouldEndSession(true)
                .addAudioPlayerPlayDirective(
                    'ENQUEUE',
                    audioUrl,
                    nextToken,
                    offset,
                    previousToken,
                    metadata
                );
        },
    

    /**
     * Build purchase directive
     */
    buildPurchaseDirective(handlerInput, action, productId) {
        const directive = {
            type: 'Connections.SendRequest',
            name: action,
            payload: {
                InSkillProduct: { productId }
            },
            token: `${action}-${Date.now()}`
        };
    
        // Add upsellMessage only if provided
        if (action === 'Upsell') {
            directive.payload.upsellMessage = utils.getMessage(handlerInput, 'upsell');
        }

        const sessionAttributes = handlerInput.attributesManager.getSessionAttributes() || {};
        sessionAttributes.purchaseInProgress = true;
        handlerInput.attributesManager.setSessionAttributes(sessionAttributes);
    
        return handlerInput.responseBuilder.addDirective(directive).withShouldEndSession(true);
    },
    // buildPurchaseDirective(handlerInput, action, productId) {
    //     return handlerInput.responseBuilder
    //         .addDirective({
    //             type: 'Connections.SendRequest',
    //             name: action,
    //             payload: {
    //                 InSkillProduct: { productId }
    //             },
    //             token: `${action}-${Date.now()}`
    //         });
    // },
    
    /**
     * Get saved playback position
     */
    getSavedOffset(handlerInput) {
        if (!CONFIG.features.savePlaybackPosition) return 0;
        
        const sessionAttributes = handlerInput.attributesManager.getSessionAttributes();
        return sessionAttributes.pauseOffset || 0;
    }
};

// ==================== STANDARD HANDLERS ====================
// These handlers cover common Alexa functionality

const LaunchRequestHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'LaunchRequest';
    },
    async handle(handlerInput) {
        const locale = handlerInput.requestEnvelope.request.locale
        const supportedISPLocales = [
            'en-US', 'en-CA', 'en-GB',
            'fr-CA', 'fr-FR',
            'de-DE',
            'it-IT',
            'ja-JP',
            'es-ES', 'es-US'
        ];

        if (!supportedISPLocales.includes(locale)) {
            // Skip ISP logic for unsupported locales
            return (await utils.buildAudioDirective(handlerInput)).getResponse();
        }

        const { status } = await utils.getISPStatus(handlerInput);
        
            // Auto-play for premium users or if premium is disabled
        if (status === 'ENTITLED') {
            return (await utils.buildAudioDirective(handlerInput)).getResponse();
        }

        const { productId } = await utils.getISPStatus(handlerInput);
        const speakOutput = utils.getMessage(handlerInput, 'ispError');
        if (!productId) {
            return handlerInput.responseBuilder
                .speak(speakOutput)
                .getResponse();
        }
        
        return utils.buildPurchaseDirective(handlerInput, 'Upsell', productId).withShouldEndSession(true).getResponse();

    }
};

const PlayAudioHandler = {
    canHandle(handlerInput) {
        const requestType = Alexa.getRequestType(handlerInput.requestEnvelope);
        if (requestType !== 'IntentRequest') return false;

        const intentName = Alexa.getIntentName(handlerInput.requestEnvelope);
        return ['AMAZON.StartOverIntent', 'AMAZON.NextIntent', 'AMAZON.PreviousIntent', 'PlayAudio'].includes(intentName);
    },
    async handle(handlerInput) {
        const { status } = await utils.getISPStatus(handlerInput);
        
        if (status === 'ENTITLED' || !CONFIG.features.usePremiumSubscriptions) {
            const offset = Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.StartOverIntent' ? 0 : utils.getSavedOffset(handlerInput);
            return (await utils.buildAudioDirective(handlerInput,offset)).getResponse();
        }

        return (await utils.buildAudioDirective(handlerInput)).getResponse();

    }
};

const PauseIntentHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest' &&
               Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.PauseIntent';
    },
    async handle(handlerInput) {
        const offset = handlerInput.requestEnvelope.context.AudioPlayer?.offsetInMilliseconds || 0;

        if (CONFIG.features.savePlaybackPosition) {
            const attributes = await handlerInput.attributesManager.getPersistentAttributes() || {};
            attributes.pauseOffset = offset;
            await handlerInput.attributesManager.setPersistentAttributes(attributes);
            await handlerInput.attributesManager.savePersistentAttributes();
        }

        console.log(`Audio paused at offset: ${offset}ms`);
        
        return handlerInput.responseBuilder
            .addAudioPlayerStopDirective()
            .withShouldEndSession(true)
            .getResponse();
    }
};

const ResumeIntentHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest' &&
               Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.ResumeIntent';
    },
    async handle(handlerInput) {
        const attributes = await handlerInput.attributesManager.getPersistentAttributes() || {};
        const offset = attributes.pauseOffset || 0;

        console.log(`Resuming audio from offset: ${offset}ms`);
        
        return (await utils.buildAudioDirective(handlerInput, offset)).getResponse();
    }
};

const SubscriptionHandler = {
    canHandle(handlerInput) {
        //if (!CONFIG.features.usePremiumSubscriptions) return false;
        const requestType = Alexa.getRequestType(handlerInput.requestEnvelope);
        if (requestType !== 'IntentRequest') return false;
        const intentName = Alexa.getIntentName(handlerInput.requestEnvelope);
        return intentName === 'SubscribeIntent';
    },
    async handle(handlerInput) {
        const { productId } = await utils.getISPStatus(handlerInput);
        const speakOutput = utils.getMessage(handlerInput, 'ispError');
        if (!productId) {
            return handlerInput.responseBuilder
                //.speak(MESSAGES.ispError)
                .speak(speakOutput)
                .getResponse();
        }
        
        return utils.buildPurchaseDirective(handlerInput, 'Buy', productId).getResponse();
    }
};

const CancelSubscriptionHandler = {
    canHandle(handlerInput) {
        if (!CONFIG.features.usePremiumSubscriptions) return false;
        
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest' &&
               Alexa.getIntentName(handlerInput.requestEnvelope) === 'CancelSubscribeIntent';
    },
    async handle(handlerInput) {
        const { productId } = await utils.getISPStatus(handlerInput);
        const speakOutput = utils.getMessage(handlerInput, 'ispError');
        if (!productId) {
            return handlerInput.responseBuilder
                //.speak(MESSAGES.ispError)
                .speak(speakOutput)
                .getResponse();
        }
        
        return utils.buildPurchaseDirective(handlerInput, 'Cancel', productId).getResponse();
    }
};

const PurchaseResponseHandler = {
    canHandle(handlerInput) {
        if (!CONFIG.features.usePremiumSubscriptions) return false;
        
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'Connections.Response' &&
               ['Buy', 'Upsell', 'Cancel'].includes(handlerInput.requestEnvelope.request.name);
    },
    async handle(handlerInput) {
        const { name, payload } = handlerInput.requestEnvelope.request;
        const purchaseResult = payload?.purchaseResult;
        
        console.log(`Purchase response - Action: ${name}, Result: ${purchaseResult}`);

        const sessionAttributes = handlerInput.attributesManager.getSessionAttributes() || {};
        if (sessionAttributes.purchaseInProgress) {
            delete sessionAttributes.purchaseInProgress;
            handlerInput.attributesManager.setSessionAttributes(sessionAttributes);
        }

        const speakOutput = utils.getMessage(handlerInput, 'premiumWelcome');
        if ((name === 'Buy' || name === 'Upsell') && purchaseResult === 'ACCEPTED') {
            return handlerInput.responseBuilder
                //.speak(MESSAGES.premiumWelcome)
                .speak(speakOutput)
                .withShouldEndSession(true)
                .addAudioPlayerPlayDirective(
                    'REPLACE_ALL',
                    CONFIG.audio.premium,
                    `audio-premium-${Date.now()}`,
                    //'zac',
                    0,
                    null,
                    await utils.getAudioMetadata(handlerInput)
                )
                .getResponse();
        }
        
        // Default: play appropriate audio based on current status
        return (await utils.buildAudioDirective(handlerInput)).getResponse();
    }
};

const NoIntentHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest' &&
               Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.NoIntent';
    },
    async handle(handlerInput) {
        return (await utils.buildAudioDirective(handlerInput)).getResponse();
    }
};

const LoopOnIntentHandler = {
    canHandle(handlerInput) {
        // if (!CONFIG.features.supportLooping) return false;
        
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest' &&
               Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.LoopOnIntent';
    },
     handle(handlerInput) {
        looping = true
        // const sessionAttributes = handlerInput.attributesManager.getSessionAttributes();
        // sessionAttributes.loopEnabled = true;
        // handlerInput.attributesManager.setSessionAttributes(sessionAttributes);
        const speakOutput = utils.getMessage(handlerInput, 'loopOn');
        console.log(speakOutput)
        return handlerInput.responseBuilder
            //.speak(MESSAGES.loopOn)
            .speak(speakOutput)
            .withShouldEndSession(true)
            .getResponse();
    }
};

const LoopOffIntentHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest' &&
               Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.LoopOffIntent';
    },
     handle(handlerInput) {
        looping = false
        // const sessionAttributes = handlerInput.attributesManager.getSessionAttributes();
        // sessionAttributes.loopEnabled = false;
        // handlerInput.attributesManager.setSessionAttributes(sessionAttributes);
        const speakOutput = utils.getMessage(handlerInput, 'loopOff');
        
        return handlerInput.responseBuilder
            //.speak(MESSAGES.loopOff)
            .speak(speakOutput)
            .withShouldEndSession(true)
            .getResponse();
    }
};

const PlaybackControllerHandler = {
    canHandle(handlerInput) {
    const requestType = Alexa.getRequestType(handlerInput.requestEnvelope);
        return requestType === 'PlaybackController.NextCommandIssued' ||
               requestType === 'PlaybackController.PreviousCommandIssued';
    },
    async handle(handlerInput) {

        const requestType = Alexa.getRequestType(handlerInput.requestEnvelope);
        console.log("PlaybackControllerHandler triggered by:", requestType);

        return (await utils.buildAudioDirective(handlerInput)).getResponse();

    }
};

const PlaybackControllerPauseHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'PlaybackController.PauseCommandIssued';
    },
    handle(handlerInput) {
        const offset = handlerInput.requestEnvelope.context.AudioPlayer?.offsetInMilliseconds || 0;
        console.log("PlaybackControllerPlayHandler triggered by: PlaybackController.PauseCommandIssued");
        if (CONFIG.features.savePlaybackPosition) {
            const sessionAttributes = handlerInput.attributesManager.getSessionAttributes();
            sessionAttributes.pauseOffset = offset;
            handlerInput.attributesManager.setSessionAttributes(sessionAttributes);
        }
        
        console.log(`Audio paused at offset: ${offset}ms`);
        
        return handlerInput.responseBuilder
            .addAudioPlayerStopDirective()
            .getResponse();
    }
};

const PlaybackControllerPlayHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'PlaybackController.PlayCommandIssued';
    },
    async handle(handlerInput) {
        console.log("PlaybackControllerPlayHandler triggered by: PlaybackController.PlayCommandIssued");
        
        return (await utils.buildAudioDirective(handlerInput)).getResponse();
    }
};

const PlaybackNearlyFinishedHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'AudioPlayer.PlaybackNearlyFinished';
    },
    async handle(handlerInput) {
        if ( looping === false ) { 
            return handlerInput.responseBuilder.getResponse() 
        } else {
        const previousToken = handlerInput.requestEnvelope.request.token;
        console.log(`PlaybackNearlyFinished: ${previousToken}`);

        console.log('PlaybackNearlyFinished: queuing next track for seamless loop.');

        // Use the new enqueue helper
        await utils.buildEnqueuedAudioDirective(handlerInput, previousToken)
        
        return handlerInput.responseBuilder.getResponse();

        }
    }
};

const PlaybackStartedHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'AudioPlayer.PlaybackStarted';
    },
    handle(handlerInput) {

        console.log('Track started, Playback Started');

        return handlerInput.responseBuilder.getResponse();
    }
};

const PlaybackFinishedHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'AudioPlayer.PlaybackFinished';
    },
    handle(handlerInput) {

        console.log('Track finished');

        return handlerInput.responseBuilder
        // .addAudioPlayerClearQueueDirective('CLEAR_ALL')
        // .addAudioPlayerStopDirective()
        .getResponse();
    }
};

const PlaybackStoppedHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'AudioPlayer.PlaybackStopped';
    },
    handle(handlerInput) {
        const offset = handlerInput.requestEnvelope.request.offsetInMilliseconds || 0;
        console.log(`Playback stopped at offset: ${offset}ms`);

        return handlerInput.responseBuilder
        .getResponse();
        
    }
};

const PlaybackFailedHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'AudioPlayer.PlaybackFailed';
    },
    handle(handlerInput) {
        console.error('Playback failed:', handlerInput.requestEnvelope.request.error);
        return handlerInput.responseBuilder
        .addAudioPlayerClearQueueDirective('CLEAR_ALL')
        .addAudioPlayerStopDirective()
        .withShouldEndSession(true) 
        .getResponse();
    }
};


const HelpIntentHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest' &&
               Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.HelpIntent';
    },
     handle(handlerInput) {

        const speakOutput = utils.getMessage(handlerInput, 'help');
        return handlerInput.responseBuilder
            //.speak(MESSAGES.help)
            .speak(speakOutput)
            //.reprompt(MESSAGES.help)
            .reprompt(speakOutput)
            .getResponse();
    }
};

const CancelAndStopIntentHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest' &&
               ['AMAZON.CancelIntent', 'AMAZON.StopIntent'].includes(
                   Alexa.getIntentName(handlerInput.requestEnvelope)
               );
    },
     handle(handlerInput) {

        const speakOutput =  utils.getMessage(handlerInput, 'goodbye');

        return handlerInput.responseBuilder
            //.speak(MESSAGES.goodbye)
            .speak(speakOutput)
            .withShouldEndSession(true)
            .addAudioPlayerStopDirective()
            .getResponse();
    }
};

const FallbackIntentHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest' &&
               Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.FallbackIntent';
    },
     handle(handlerInput) {

        const speakOutput =  utils.getMessage(handlerInput, 'fallback');

        return handlerInput.responseBuilder
            //.speak(MESSAGES.fallback)
            .speak(speakOutput)
            //.reprompt(MESSAGES.fallback)
            .reprompt(speakOutput)
            .getResponse();
    }
};

const AboutIntentHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest' &&
               Alexa.getIntentName(handlerInput.requestEnvelope) === 'AboutIntent';
    },
     handle(handlerInput) {

        const speakOutput = utils.getMessage(handlerInput, 'help');
        return handlerInput.responseBuilder
            //.speak(MESSAGES.help)
            .speak(speakOutput)
            //.reprompt(MESSAGES.help)
            .reprompt(speakOutput)
            .getResponse();
    }
};

const RepeatIntentHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest' &&
               Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.RepeatIntent';
    },
    async handle(handlerInput) {
        return (await utils.buildAudioDirective(handlerInput)).getResponse();
    }
};

const SessionEndedRequestHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'SessionEndedRequest';
    },
    handle(handlerInput) {
        const { reason, error } = handlerInput.requestEnvelope.request;
        console.log(`Session ended - Reason: ${reason}`, error ? `Error: ${JSON.stringify(error)}` : '');
        
        return handlerInput.responseBuilder.getResponse();
    }
};

// ==================== CUSTOM HANDLERS ====================
// Add your custom intent handlers here

/* Example Custom Handler:
const CustomTrackSelectionHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest' &&
               Alexa.getIntentName(handlerInput.requestEnvelope) === 'SelectTrackIntent';
    },
    async handle(handlerInput) {
        const slots = handlerInput.requestEnvelope.request.intent.slots;
        const trackName = slots.TrackName.value;
        
        // Your custom logic here
        
        return (await utils.buildAudioDirective(handlerInput, 0, trackName)).getResponse();
    }
};
*/

// ==================== ERROR HANDLER ====================

const ErrorHandler = {
    canHandle() {
        return true;
    },
     handle(handlerInput, error) {
        console.error('Error:', error.message, error.stack);

        const speakOutput =  utils.getMessage(handlerInput, 'error');
        
        return handlerInput.responseBuilder
            //.speak(MESSAGES.error)
            .speak(speakOutput)
            //.reprompt(MESSAGES.error)
            .reprompt(speakOutput)
            .getResponse();
    }
};

// ==================== INTERCEPTORS ====================

const LoggingRequestInterceptor = {
    process(handlerInput) {
        console.log(`Request: ${JSON.stringify(handlerInput.requestEnvelope.request)}`);
    }
};

const LoggingResponseInterceptor = {
    process(handlerInput, response) {
        console.log(`Response: ${JSON.stringify(response)}`);
    }
};

// ==================== SKILL BUILDER ====================
// Add your custom handlers to the appropriate section below

const standardHandlers = [
    LaunchRequestHandler,
    PlayAudioHandler,
    PauseIntentHandler,
    ResumeIntentHandler,
    NoIntentHandler,
    PlaybackControllerHandler,
    PlaybackControllerPauseHandler,
    PlaybackControllerPlayHandler,
    PlaybackNearlyFinishedHandler,
    PlaybackStartedHandler,
    PlaybackFinishedHandler,
    PlaybackStoppedHandler,
    PlaybackFailedHandler,
    HelpIntentHandler,
    CancelAndStopIntentHandler,
    FallbackIntentHandler,
    AboutIntentHandler,
    RepeatIntentHandler,
    SessionEndedRequestHandler
];

const premiumHandlers = CONFIG.features.usePremiumSubscriptions ? [
    SubscriptionHandler,
    CancelSubscriptionHandler,
    PurchaseResponseHandler
] : [];

const loopHandlers = CONFIG.features.supportLooping ? [
    LoopOnIntentHandler,
    LoopOffIntentHandler
] : [];

// Add your custom handlers here
const customHandlers = [
    // CustomTrackSelectionHandler,
    // AnotherCustomHandler,
];

// Build and export the skill
exports.handler = Alexa.SkillBuilders.custom()
    .addRequestHandlers(
        ...standardHandlers,
        ...premiumHandlers,
        ...loopHandlers,
        ...customHandlers
    )
    .addErrorHandlers(ErrorHandler)
    .addRequestInterceptors(LoggingRequestInterceptor)
    .addResponseInterceptors(LoggingResponseInterceptor)
    .withCustomUserAgent(`${CONFIG.skill.name}/${CONFIG.skill.version}`)
    .withApiClient(new Alexa.DefaultApiClient())
    .withPersistenceAdapter(
        new persistenceAdapter.DynamoDbPersistenceAdapter({
            tableName: `${CONFIG.skill.name.replace(/\s+/g, '')}-AudioPlaybackState`,
            createTable: true
        })
    )
    .lambda();
