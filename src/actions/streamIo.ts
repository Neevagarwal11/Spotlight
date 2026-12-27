'use server'
import { Attendee } from '@prisma/client'
import {UserRequest} from '@stream-io/video-react-sdk'
import {getStreamClient} from '@/lib/stream/streamClient'

export const getStreamIoToken = async (
    attendee: Attendee | null,
    callId?: string
) => {

    try{
        const userId = attendee?.id || 'guest'
        const newUser: UserRequest = {
            id: userId,
            name: attendee?.name || 'Guest',
            image: `https://api.dicebear.com/7.x/avataaars/svg?seed=${attendee?.name || 'Guest'}`,
        }
        
        await getStreamClient.upsertUsers([newUser])

        if (callId) {
            const call = getStreamClient.video.call('livestream', callId)
            const callResponse = await call.getOrCreate({
                data: {
                    created_by_id:
                        process.env.NEXT_PUBLIC_STREAM_USER_ID || userId,
                    settings_override: {
                        backstage: {
                            enabled: false,
                        },
                    },
                },
            })

            if (callResponse.call.backstage) {
                await call.goLive()
            }
        }

        const validity = 60 * 60 * 60
        const token = getStreamClient.generateUserToken({
            user_id: userId,
            validity_in_seconds: validity,
        })

        return token


    }catch(error){
        console.error('Error generating Stream IO token:' , error)

        throw new Error('Failed to generate StreamIO token')
    }

}