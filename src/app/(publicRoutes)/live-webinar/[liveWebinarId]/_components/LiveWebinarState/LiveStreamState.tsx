'use client'
import { WebinarWithPresenter } from '@/lib/type'
import { User } from '@prisma/client'
import React, { useMemo } from 'react'
import { StreamVideoClient, User as StreamUser, StreamVideo } from '@stream-io/video-react-sdk'
import CustomLiveStreamPlayer from './CustomLiveStreamPlayer'

type Props = {
    apiKey: string
    token:string
    callId:string
    webinar: WebinarWithPresenter
    user: User
}

const LiveStreamState = ({apiKey, token, callId, webinar, user}: Props) => {
    const client = useMemo(() => {
        const hostUser: StreamUser = {
            id: process.env.NEXT_PUBLIC_STREAM_USER_ID || user.id,
            name: user.name,
            image: user.profileImage,
        }
        return StreamVideoClient.getOrCreateInstance({ apiKey, user: hostUser, token })
    }, [apiKey, token, user.id, user.name, user.profileImage])
    
  return (
    <StreamVideo client={client}>
        <CustomLiveStreamPlayer
            callId={callId}
            callType ='livestream'
            webinar = {webinar}
            username={user.name}
            token={token}
        />
    </StreamVideo>


  )
}

export default LiveStreamState