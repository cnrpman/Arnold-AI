import React from "react"

import { render, screen } from "@testing-library/react"

import App from "./App"

describe("App", () => {
  it("renders the weekly review shell", () => {
    render(<App />)

    expect(screen.getByText("Sahara Weekly Review")).toBeInTheDocument()
    expect(screen.getByRole("tab", { name: "Follow-up" })).toBeInTheDocument()
    expect(
      screen.getByRole("tab", { name: "Meeting Script" }),
    ).toBeInTheDocument()
    expect(screen.getByText("Idle")).toBeInTheDocument()
    expect(screen.getByText("Waiting to run")).toBeInTheDocument()
    expect(screen.getByPlaceholderText("Atlassian account email")).toBeInTheDocument()
    expect(screen.getByPlaceholderText("Jira API token")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Validate Jira" })).toBeInTheDocument()
  })
})
