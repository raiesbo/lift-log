# Lift Log

LL, or Lift Log, is a simple app to track your lifts.

After years of training without any kind of tracking system or progression logging, I decided,as a software engineer, to
build my own. Since I am solving a problem for myself and hosting it on my own server, the system is intentionally
overengineered, applying certain architectures and patterns purely for learning purposes.

The application is deployed using Docker containers running on a Kubernetes cluster.

As this project is mainly focused on learning, there is no AI involved, except for occasional back and forth discussions
to explore the best ways to implement certain features and tradeoffs.

## Tech Stack

### Client
- React
- Zustand

### Server
- Go

### Infrastructure
- Docker
- Kubernetes
