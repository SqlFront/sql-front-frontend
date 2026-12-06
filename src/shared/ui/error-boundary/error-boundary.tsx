import React, { Component, ErrorInfo, ReactNode } from "react";
import { Button } from "@/shared/ui/button/button";
import { Title } from "@/shared/ui/title/title";
import { Text } from "@/shared/ui/text/text";
import styles from "./error-boundary.module.scss";

interface ErrorBoundaryProps {
  children?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error("Uncaught error in ErrorBoundary:", error, errorInfo);
  }

  private handleReload = (): void => {
    if (typeof window !== "undefined") {
      window.location.reload();
    }
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className={styles.container}>
          <div className={styles.card}>
            <Title color="black" size="2.5vw">
              Что-то пошло не так
            </Title>
            <Text color="grayMid" align="center" size="1.1vw">
              Произошла непредвиденная ошибка при отображении страницы.
            </Text>
            {this.state.error?.message && (
              <p className={styles.errorDetails}>{this.state.error.message}</p>
            )}
            <Button
              color="red"
              width="18vw"
              padding="0.8vw 1.5vw"
              onClick={this.handleReload}
            >
              Перезагрузить страницу
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
