import { onAuthenticateuser } from '@/actions/auth'
import { getWebinarById } from '@/actions/webinar'
import { StreamClient } from '@stream-io/node-sdk'
import React from 'react'
import RenderWebinar from './_components/RenderWebinar'

type Props={

    params:Promise<{
        liveWebinarId:string
    }>
    searchParams: Promise<{
        error:string
    }>

}

const page = async ({params,searchParams} : Props) => {


    const { liveWebinarId } = await params
    const {error} = await searchParams

    const webinarData = await getWebinarById(liveWebinarId)
    if(!webinarData){
        return(
            <div className='w-full min-h-screen flex justify-center items-center text-lg sm:text-4xl'>
                Webinar not found
            </div>
        )
    }

    const checkUser = await onAuthenticateuser()

    const apikey = process.env.NEXT_PUBLIC_STREAM_API_KEY as string
    const streamSecret = process.env.STREAM_SECRET
    const streamUserId = process.env.NEXT_PUBLIC_STREAM_USER_ID || checkUser.user?.id || 'host'
    const callId = process.env.STREAM_CALL_TO || liveWebinarId

    let token = process.env.STREAM_TOKEN as string
    if (apikey && streamSecret && streamUserId) {
        const streamClient = new StreamClient(apikey, streamSecret)
        token = streamClient.generateUserToken({
            user_id: streamUserId,
            validity_in_seconds: 60 * 60 * 4,
        })
    }


  return (
    <div className='w-full min-h-screen mx-auto'>
        <RenderWebinar
            apiKey = {apikey}
            token = {token}
            callId = {callId}
            user = {checkUser.user || null}
            error = {error}
            webinar={webinarData}
        />
    </div>

  )
}

export default page