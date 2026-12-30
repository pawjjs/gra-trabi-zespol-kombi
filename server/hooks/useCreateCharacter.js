import { createUserWithEmailAndPassword } from '@firebase/auth';
import { setDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db, auth} from '../firebase.js';

export const useCreateCharacter = async (characterData) =>{
    try{
        await setDoc(doc(db, 'Characters', characterData.id),{
            characterData
        });
        //console.log(characterData.id+" created a character!");
        return characterData.id+" created a character!";
    }
    catch(err){
        throw err ;
    }
};