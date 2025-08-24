/* *
 * Alexa Skill Template - Audio Player with Premium Subscriptions
 * 
 * This template provides a foundation for creating Alexa skills with:
 * - Audio playback functionality
 * - Premium subscription support (ISP - In-Skill Purchases)
 * - Standard Alexa intents (Help, Stop, Cancel, etc.)
 * - Loop mode support
 * - Comprehensive error handling and logging
 * 
 * To customize this template:
 * 1. Update the CONFIG object with your skill's details
 * 2. Modify the MESSAGES object with your skill's responses
 * 3. Add custom intents to the CUSTOM_HANDLERS section
 * 4. Update the skill builder at the bottom if adding new handlers
 * */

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
    premiumFeatures: [
        "upgraded sound quality",
        "extended tracks for improved looping",
        "no interruptions"
    ]
};

// ==================== MESSAGES SECTION ====================
// Customize all user-facing messages here

const MESSAGES = {
    // Welcome & Launch
    welcome: `Welcome to ${CONFIG.skill.name}! Would you like me to start playing?`,

    // Upsell & Premium
    upsell: `${CONFIG.skill.name} Pro includes ${CONFIG.premiumFeatures.join(', ')}. New subscribers can try it for free. Are you interested?`,
    premiumWelcome: `Thank you for subscribing to ${CONFIG.skill.name} Pro! Enjoy your enhanced experience.`,
    
    // Help & Information
    help: `${CONFIG.skill.name} helps you relax and focus with soothing sounds. You can say 'play', 'pause', 'resume', or 'stop'. ${CONFIG.features.supportLooping ? "You can also say 'loop on' or 'loop off' to control continuous playback. " : ""}${CONFIG.features.usePremiumSubscriptions ? "Premium subscribers get access to higher quality and longer tracks." : ""} What would you like to do?`,
    
    // Status Messages
    loopOn: "Loop mode is now on. The audio will replay continuously.",
    loopOff: "Loop mode is now off. The audio will stop after playing once.",
    goodbye: "Thanks for using " + CONFIG.skill.name + ". Goodbye!",
    
    // Error Messages
    error: "Sorry, something went wrong. Please try again.",
    fallback: "I didn't understand that command. You can say 'help' for available options.",
    ispError: "There was an error accessing premium content. Please try again later.",
    audioError: "I'm having trouble playing the audio. Please try again.",
    
    // Custom Messages (add your own as needed)
    // customMessage1: "Your custom message here",
};

// ==================== UTILITY FUNCTIONS ====================
// Core utility functions - modify only if needed

const utils = {
    /**
     * Get ISP (In-Skill Purchase) status for the user
     */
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
            directive.payload.upsellMessage = MESSAGES.upsell;
        }

        const sessionAttributes = handlerInput.attributesManager.getSessionAttributes() || {};
        sessionAttributes.purchaseInProgress = true;
        handlerInput.attributesManager.setSessionAttributes(sessionAttributes);
    
        return handlerInput.responseBuilder.addDirective(directive).withShouldEndSession(true);
    },
    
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
        const { status } = await utils.getISPStatus(handlerInput);
        
        // Auto-play for premium users or if premium is disabled
        if (status === 'ENTITLED' || !CONFIG.features.usePremiumSubscriptions) {
            return (await utils.buildAudioDirective(handlerInput)).getResponse();
        }
        
        // Show upsell for free users
        const { productId } = await utils.getISPStatus(handlerInput);
        
        if (!productId) {
            return handlerInput.responseBuilder
                .speak(MESSAGES.ispError)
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
        return ['AMAZON.StartOverIntent', 'AMAZON.NextIntent', 'AMAZON.PreviousIntent', 'PlayAudioIntent'].includes(intentName);
    },
    async handle(handlerInput) {
        const { status } = await utils.getISPStatus(handlerInput);
        
        if (status === 'ENTITLED' || !CONFIG.features.usePremiumSubscriptions) {
            const offset = Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.StartOverIntent' ? 0 : utils.getSavedOffset(handlerInput);
            return (await utils.buildAudioDirective(handlerInput, offset)).getResponse();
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
        if (!CONFIG.features.usePremiumSubscriptions) return false;
        const requestType = Alexa.getRequestType(handlerInput.requestEnvelope);
        if (requestType !== 'IntentRequest') return false;
        const intentName = Alexa.getIntentName(handlerInput.requestEnvelope);
        return intentName === 'SubscribeIntent';
    },
    async handle(handlerInput) {
        const { productId } = await utils.getISPStatus(handlerInput);
        
        if (!productId) {
            return handlerInput.responseBuilder
                .speak(MESSAGES.ispError)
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
        
        if (!productId) {
            return handlerInput.responseBuilder
                .speak(MESSAGES.ispError)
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
        
        if ((name === 'Buy' || name === 'Upsell') && purchaseResult === 'ACCEPTED') {
            return handlerInput.responseBuilder
                .speak(MESSAGES.premiumWelcome)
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
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest' &&
               Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.LoopOnIntent';
    },
    handle(handlerInput) {
        looping = true
        
        return handlerInput.responseBuilder
            .speak(MESSAGES.loopOn)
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
        
        return handlerInput.responseBuilder
            .speak(MESSAGES.loopOff)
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
    async handle(handlerInput) {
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
        await utils.buildEnqueuedAudioDirective(handlerInput, previousToken);

        return handlerInput.responseBuilder.getResponse();

        }
    }
};

const PlaybackStartedHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'AudioPlayer.PlaybackStarted';
    },
    async handle(handlerInput) {

        console.log('Track started, Playback Started');

        return handlerInput.responseBuilder.getResponse();
    }
};

const PlaybackFinishedHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'AudioPlayer.PlaybackFinished';
    },
    async handle(handlerInput) {

        console.log('Track finished, looping disabled');

        return handlerInput.responseBuilder.getResponse();
    }
};

const PlaybackStoppedHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'AudioPlayer.PlaybackStopped';
    },
    handle(handlerInput) {
        const offset = handlerInput.requestEnvelope.request.offsetInMilliseconds || 0;
        console.log(`Playback stopped at offset: ${offset}ms`);

        return handlerInput.responseBuilder.getResponse();
        
    }
};

const HelpIntentHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest' &&
               Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.HelpIntent';
    },
    handle(handlerInput) {
        return handlerInput.responseBuilder
            .speak(MESSAGES.help)
            .reprompt(MESSAGES.help)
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
        return handlerInput.responseBuilder
            .speak(MESSAGES.goodbye)
            .addAudioPlayerStopDirective()
            .withShouldEndSession(true)
            .getResponse();
    }
};

const FallbackIntentHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest' &&
               Alexa.getIntentName(handlerInput.requestEnvelope) === 'AMAZON.FallbackIntent';
    },
    handle(handlerInput) {
        return handlerInput.responseBuilder
            .speak(MESSAGES.fallback)
            .reprompt(MESSAGES.fallback)
            .getResponse();
    }
};

const AboutIntentHandler = {
    canHandle(handlerInput) {
        return Alexa.getRequestType(handlerInput.requestEnvelope) === 'IntentRequest' &&
               Alexa.getIntentName(handlerInput.requestEnvelope) === 'AboutIntent';
    },
     handle(handlerInput) {
        return handlerInput.responseBuilder
        .speak(MESSAGES.help)
        .reprompt(MESSAGES.help)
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
        
        return handlerInput.responseBuilder
            .speak(MESSAGES.error)
            .reprompt(MESSAGES.error)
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
    