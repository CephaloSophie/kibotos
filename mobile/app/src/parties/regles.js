/**
 * Les règles que le téléphone partage avec le serveur et le web : où chaque
 * carte se range, ce qu'une pochette laisse voir, ce que donne une couleur
 * libre, ce qu'on cherche et ce qu'on échange. Elles ne s'écrivent qu'une fois.
 */
import * as pochettes from '../../../../server/src/modules/binders/domain/pocketPlan.js';
import * as transparence from '../../../../server/src/modules/binders/domain/seeThrough.js';
import * as besoins from '../../../../server/src/modules/tradebook/domain/tradeNeeds.js';
import * as couleur from '../../../../client/src/features/binders/domain/freeCover.js';
import * as mur from '../../../../client/src/features/binders/domain/binderWall.js';
import * as recherche from '../../../../client/src/shared/format/search.js';
import * as carnet from '../../../../client/src/features/tradebook/domain/tradeTabs.js';

window.KBRegles = { ...pochettes, ...transparence, ...besoins, ...couleur, ...mur, ...recherche, ...carnet };
