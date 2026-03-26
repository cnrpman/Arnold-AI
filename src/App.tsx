import React from "react"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { BOARD_SCOPE } from "@/config/board-scope"

function App() {
  return (
    <main className="min-h-screen bg-[var(--app-canvas)] text-slate-900">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 px-6 py-8">
        <header className="rounded-3xl border border-slate-200 bg-white/90 p-6 shadow-sm">
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-teal-700">
            {BOARD_SCOPE.label}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            Sahara Weekly Review
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            A lightweight localhost tool for Jira follow-up and meeting prep.
          </p>
        </header>

        <Tabs defaultValue="follow-up" className="flex flex-1 flex-col gap-4">
          <TabsList className="w-fit rounded-full bg-white/90 p-1 shadow-sm">
            <TabsTrigger value="follow-up">Follow-up</TabsTrigger>
            <TabsTrigger value="meeting-script">Meeting Script</TabsTrigger>
          </TabsList>

          <TabsContent
            value="follow-up"
            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            Add the `Run Follow-up` interaction in Task 6.
          </TabsContent>

          <TabsContent
            value="meeting-script"
            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            Add the meeting-script controls in Task 8.
          </TabsContent>
        </Tabs>
      </div>
    </main>
  )
}

export default App
